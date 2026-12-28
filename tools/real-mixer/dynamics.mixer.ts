import { afterAll, beforeAll, expect, test } from 'vitest';
import { getCompressorOutput, toRatio, toThresholdDB } from '../../src/utils/dynamics';
import { parseMeters } from '../../src/utils/meters';
import { TestClient, wait } from '../mock-mixer/contract';
import { startGuardedProxy } from './proxy.mjs';

/* Compares the conversions and the gain reduction meter with the mixer. The signal is the noise of an open preamp. */
const PORT = 8091;
let proxy: Awaited<ReturnType<typeof startGuardedProxy>>;
let mixer: TestClient;

/** Loudest value of several meter messages, because noise is never constant */
async function measure() {
  await wait(1000);
  const meters = [];
  for (let i = 0; i < 20; i++) {
    meters.push(parseMeters(mixer.meters)['i.0']);
    await wait(50);
  }
  return { pre: Math.max(...meters.map(meter => meter.pre)), reduction: Math.max(...meters.map(meter => meter.reduction)), gateOpen: meters.at(-1)!.gateOpen };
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

test('gain reduction meter and compressor curve', async () => {
  const { pre: input } = await measure();
  const [threshold, ratio] = [0, 0.5];
  mixer.set('i.0.dyn.ratio', ratio);
  const { pre: output, reduction } = await measure();

  const expected = input - getCompressorOutput(input, { threshold: toThresholdDB(threshold), ratio: toRatio(ratio), makeup: 0, softKnee: false });
  expect(Math.abs(input - output - expected)).toBeLessThan(3);
  expect(Math.abs(reduction - expected)).toBeLessThan(3);
});

test('gate closes below its threshold', async () => {
  mixer.set('i.0.dyn.ratio', 1);
  expect((await measure()).gateOpen).toBe(true);
  mixer.set('i.0.gate.thresh', 0.9);
  expect((await measure()).gateOpen).toBe(false);
});
