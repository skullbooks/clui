import { frequencyToFaderValue } from 'soundcraft-ui-connection';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { getReductionDB, toDeEsserFrequency, toThresholdDB } from '../../src/utils/dynamics';
import { DELAY, getNoteMs } from '../../src/utils/effects';
import { parseMeters } from '../../src/utils/meters';
import { Changes, MixerState } from '../../src/utils/muteState';
import { getLinkChanges, getUnlinkChanges } from '../../src/utils/stereoLink';
import { TestClient, wait } from '../mock-mixer/contract';
import { startGuardedProxy } from './proxy.mjs';

/*
 * Checks what cannot be known from the protocol: pan of a stereo AUX, scales of the de-esser, times of the delay and the
 * curve of the compressor. The signal is the noise of an open preamp, 48 dB louder by the gain of the compressor.
 */
const PORT = 8090;
const UNITY = 0.7647058824;
let proxy: Awaited<ReturnType<typeof startGuardedProxy>>;
let mixer: TestClient;
/** Channel of the spectrum analyser, `restore()` leaves out everything that starts with `var.` */
let analysed: string | number | undefined;

const run = (changes: Changes) => changes.forEach(([path, value]) => mixer.set(path, value));
const set = (values: Record<string, number | string>) => run(Object.entries(values));

/** Average, because noise is never constant */
async function measure(channelId: string) {
  await wait(500);
  const COUNT = 20;
  let [pre, reduction] = [0, 0];
  for (let i = 0; i < COUNT; i++, await wait(50)) {
    const meter = parseMeters(mixer.meters)[channelId];
    pre += meter.pre / COUNT;
    reduction += meter.reduction / COUNT;
  }
  return { pre, reduction };
}

beforeAll(async () => {
  proxy = await startGuardedProxy(PORT, console.log);
  mixer = new TestClient(PORT);
  await wait(1500);
  await mixer.remember();
  analysed = mixer.state['var.rta'];
  // the master stays closed, nobody has to hear the noise
  set({ 'm.mix': 0, mgmask: 0 });
  ['i.0', 'i.1', 'a.8', 'a.9'].forEach(id => run(getUnlinkChanges(mixer.state as MixerState, id)));
  set({
    'i.0.src': 'hw.0', 'hw.0.gain': 1, 'hw.0.phantom': 0, 'i.0.mute': 0, 'i.0.mgmask': 0, 'i.0.vca': -1, 'i.0.mix': UNITY, 'i.0.pan': 0.5, 'i.0.subgroup': 0,
    'i.0.gate.bypass': 1, 'i.0.gate.enabled': 0, 'i.0.eq.bypass': 1, 'i.0.deesser.enabled': 0,
    'i.0.dyn.bypass': 0, 'i.0.dyn.threshold': 1, 'i.0.dyn.ratio': 1, 'i.0.dyn.outgain': 1,
    's.0.mix': 0, 's.0.mute': 0, 's.0.mgmask': 0, 's.0.eq.bypass': 1, 's.0.gate.bypass': 1, 's.0.gate.enabled': 0,
    's.0.dyn.bypass': 0, 's.0.dyn.threshold': 1, 's.0.dyn.ratio': 1, 's.0.dyn.outgain': 1 / 3, 's.0.dyn.softknee': 0, 's.0.dyn.attack': 0, 's.0.dyn.release': 0.3,
  });
});

afterAll(async () => {
  const differences = await mixer.restore();
  if (analysed !== undefined) mixer.set('var.rta', analysed);
  await wait(200);
  mixer.close();
  await proxy.stop();
  expect(differences).toEqual([]);
});

test('the pan of a send only works while the AUX is linked, 0 is left', async () => {
  for (const bus of [8, 9]) set({ [`a.${bus}.matrix`]: 0, [`i.0.aux.${bus}.value`]: UNITY, [`i.0.aux.${bus}.mute`]: 0, [`i.0.aux.${bus}.post`]: 0 });
  const getSides = async (pan: number) => {
    set({ 'i.0.aux.8.pan': pan, 'i.0.aux.9.pan': pan });
    await wait(700);
    const meters = parseMeters(mixer.meters);
    return ['a.8', 'a.9'].map(id => meters[id].pre > -60);
  };
  expect(await getSides(0)).toEqual([true, true]);
  run(getLinkChanges(mixer.state as MixerState, 'a.8'));
  expect(await getSides(0)).toEqual([true, false]);
  expect(await getSides(0.5)).toEqual([true, true]);
  expect(await getSides(1)).toEqual([false, true]);
});

test('the compressor divides the amplitude above the threshold', async () => {
  const { pre: input } = await measure('s.0');
  // Far above the threshold, where the peaks of the noise hardly matter. Dividing the dB would be 15, 22.5 and 27 dB instead
  // of 5.8, 11.3 and 18.4.
  for (const [over, ratio] of [[30, 0.5], [30, 0.25], [30, 0.1]]) {
    const threshold = (input - over + 90) / 96;
    set({ 's.0.dyn.threshold': threshold, 's.0.dyn.ratio': ratio });
    const { reduction } = await measure('s.0');
    expect(Math.abs(reduction - getReductionDB(input - toThresholdDB(threshold), 1 / ratio)), `${over} dB, ${ratio}: ${reduction}`).toBeLessThan(2.5);
  }
});

test('the de-esser cuts at its frequency', async () => {
  const getSpectrum = async () => {
    await wait(900);
    const sums: number[] = [];
    const receive = (message: string) => Buffer.from(message.slice(4), 'base64').forEach((level, i) => { sums[i] = (sums[i] ?? 0) + level; });
    mixer.onSpectrum = receive;
    await wait(1000);
    mixer.onSpectrum = undefined;
    return sums;
  };
  set({ 'var.rta': 'i.0', 'i.0.deesser.threshold': 0, 'i.0.deesser.ratio': 0 });
  const before = await getSpectrum();
  const START = frequencyToFaderValue(20.6);
  for (const value of [0, 0.5, 1]) {
    set({ 'i.0.deesser.enabled': 1, 'i.0.deesser.freq': value });
    const cut = (await getSpectrum()).map((level, i) => before[i] - level);
    const lowest = cut.indexOf(Math.max(...cut));
    const position = START + (1 - START) * lowest / (cut.length - 1);
    // 0.05 is less than half an octave
    expect(Math.abs(position - frequencyToFaderValue(toDeEsserFrequency(value))), `${value}`).toBeLessThan(0.05);
  }
});

test('delay times in ms and as a note', async () => {
  set({
    'f.1.fxtype': DELAY, 'f.1.bypass': 0, 'f.1.par3': 0, 'f.1.par4': 1, 'f.1.mute': 0, 'f.1.mgmask': 0, 'i.0.deesser.enabled': 0,
    'i.0.fx.1.value': 1, 'i.0.fx.1.post': 0, 'i.0.fx.1.mute': 1,
  });
  const getEcho = async (values: Record<string, number>) => {
    set(values);
    await wait(1200);
    const start = performance.now();
    set({ 'i.0.fx.1.mute': 0 });
    setTimeout(() => set({ 'i.0.fx.1.mute': 1 }), 100);
    while (parseMeters(mixer.meters)['f.1'].pre < -50 && performance.now() - start < 2500) await wait(5);
    return performance.now() - start;
  };
  for (const [par1, par2, bpm, expected] of [[0.5, 0, 60, 562], [0, 0.5, 60, getNoteMs(0.5, 60)], [0, 0.5, 120, getNoteMs(0.5, 120)], [0, 0.125, 60, getNoteMs(0.125, 60)]]) {
    const echo = await getEcho({ 'f.1.par1': par1, 'f.1.par2': par2, 'f.1.bpm': bpm });
    // the meters arrive every 50 ms, and with some delay
    expect(echo - expected, `${par1} ${par2} ${bpm}`).toBeGreaterThan(0);
    expect(echo - expected, `${par1} ${par2} ${bpm}`).toBeLessThan(160);
  }
}, 25_000);
