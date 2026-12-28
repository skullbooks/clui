import { afterAll, beforeAll, expect, test } from 'vitest';
import { Meter, parseMeters } from '../../src/utils/meters';
import { TestClient, wait } from '../mock-mixer/contract';
import { startGuardedProxy } from './proxy.mjs';

/* Compares the gain reduction meter and the gate with the mixer. The signal is the noise of an open preamp. */
const PORT = 8091;
let proxy: Awaited<ReturnType<typeof startGuardedProxy>>;
let mixer: TestClient;

/** Average of several meter messages, because noise is never constant */
async function measure() {
  await wait(1000);
  const meters: Meter[] = [];
  for (let i = 0; i < 20; i++) {
    meters.push(parseMeters(mixer.meters)['i.0']);
    await wait(50);
  }
  const average = (key: 'pre' | 'reduction') => meters.reduce((sum, meter) => sum + meter[key], 0) / meters.length;
  return { pre: average('pre'), reduction: average('reduction'), gateOpen: meters.at(-1)!.gateOpen };
}

beforeAll(async () => {
  proxy = await startGuardedProxy(PORT, console.log);
  mixer = new TestClient(PORT);
  await wait(1500);
  await mixer.remember();
  // the master stays closed, nobody has to hear the noise
  Object.entries({
    'm.mix': 0, 'i.0.mix': 0, 'hw.0.gain': 1, 'i.0.eq.bypass': 1, 'i.0.gate.thresh': 0, 'i.0.gate.bypass': 0, 'i.0.dyn.bypass': 0,
    'i.0.dyn.outgain': 1 / 3, 'i.0.dyn.softknee': 0, 'i.0.dyn.attack': 0, 'i.0.dyn.ratio': 1, 'i.0.dyn.threshold': 0,
  }).forEach(([path, value]) => mixer.set(path, value));
});

afterAll(async () => {
  const differences = await mixer.restore();
  mixer.close();
  await proxy.stop();
  expect(differences).toEqual([]);
});

test('the gain reduction meter shows how much the level drops', async () => {
  const { pre: input } = await measure();
  // everything is above the threshold of -90 dB
  const reductions = [];
  for (const ratio of [0.75, 0.5, 0.25]) {
    mixer.set('i.0.dyn.ratio', ratio);
    const { pre, reduction } = await measure();
    // the meter shows what really happens with the level
    expect(Math.abs(input - pre - reduction)).toBeLessThan(3);
    reductions.push(reduction);
  }
  // A higher ratio reduces more. The exact curve cannot be checked with noise: it is close to the lowest threshold, and
  // the compressor does not measure its peaks.
  expect(reductions).toEqual([...reductions].sort((x, y) => x - y));
});

test('gate closes below its threshold', async () => {
  mixer.set('i.0.dyn.ratio', 1);
  expect((await measure()).gateOpen).toBe(true);
  mixer.set('i.0.gate.thresh', 0.9);
  expect((await measure()).gateOpen).toBe(false);
});
