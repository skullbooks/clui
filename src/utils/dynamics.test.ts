import { expect, test } from 'vitest';
import { formatMs, formatRatio, getCompressorOutput, getGateOutput, toCompReleaseMs, toGateDepthDB, toMakeupDB, toRatio, toThresholdDB } from './dynamics';

test('converts like the Soundcraft app', () => {
  expect([0, 0.9375, 1].map(toThresholdDB)).toEqual([-90, 0, 6]);
  expect([0, 1 / 3].map(toMakeupDB)).toEqual([-24, 0]);
  expect([0, 1].map(toGateDepthDB)).toEqual([60, 0]);
  expect([0, 1].map(toCompReleaseMs)).toEqual([10, 2000]);
  expect([0, 0.25, 1].map(toRatio).map(formatRatio)).toEqual(['∞ : 1', '4.0 : 1', '1.0 : 1']);
  expect([1, 40.4, 1500].map(formatMs)).toEqual(['1.0 ms', '40 ms', '1.50 s']);
});

test('compressor curve', () => {
  const hard = { threshold: -20, ratio: 4, makeup: 0, softKnee: false };
  expect([-40, -20, 0].map(input => getCompressorOutput(input, hard))).toEqual([-40, -20, -15]);
  const soft = { ...hard, makeup: 6, softKnee: true };
  expect(getCompressorOutput(-40, soft)).toBe(-34);
  expect(getCompressorOutput(-20, soft)).toBeLessThan(-14);
  expect(getCompressorOutput(0, soft)).toBe(-9);
});

test('gate curve', () => {
  expect([-50, -30].map(input => getGateOutput(input, { threshold: -40, depth: 20 }))).toEqual([-70, -30]);
});
