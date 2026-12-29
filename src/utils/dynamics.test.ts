import { expect, test } from 'vitest';
import { formatMs, formatRatio, getCompressorOutput, getGateOutput, getNominalOutput, getReductionDB, toCompReleaseMs, toGateDepthDB, toMakeupDB, toRatio, toThresholdDB } from './dynamics';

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
  expect([-40, -20].map(input => getCompressorOutput(input, hard))).toEqual([-40, -20]);
  // 1 + (10 - 1) / 4 times the amplitude of the threshold
  expect(getCompressorOutput(0, hard)).toBeCloseTo(-20 + 20 * Math.log10(3.25));
  expect(getCompressorOutput(0, { ...hard, ratio: Infinity })).toBeCloseTo(-20);
  const soft = { ...hard, makeup: 6, softKnee: true };
  expect(getCompressorOutput(-40, soft)).toBe(-34);
  expect(getCompressorOutput(-20, soft)).toBeLessThan(-14);
  expect(getCompressorOutput(0, soft)).toBeCloseTo(getCompressorOutput(0, hard) + 6);
});

test('normal curve of a compressor', () => {
  const curve = { threshold: -20, ratio: 4, makeup: 0, softKnee: false };
  expect([-40, -20, 0].map(input => getNominalOutput(input, curve))).toEqual([-40, -20, -15]);
  expect(getNominalOutput(0, { ...curve, makeup: 6, softKnee: true })).toBe(-9);
  // a limiter is the same in both
  const limiter = { ...curve, ratio: Infinity };
  expect(getNominalOutput(0, limiter)).toBeCloseTo(getCompressorOutput(0, limiter));
});

test('gain reduction as measured with a real Ui24R', () => {
  // dB above the threshold, ratio, measured reduction
  for (const [over, ratio, measured] of [[10, 2, 3.5], [20, 2, 5.1], [45, 2, 5.7], [20, 4, 9.5], [45, 4, 11.7], [20, 10, 14.4], [45, 10, 19.6], [20, 4 / 3, 2.3]]) {
    expect(Math.abs(getReductionDB(over, ratio) - measured), `${over} dB, ${ratio}:1`).toBeLessThan(0.5);
  }
});

test('gate curve', () => {
  expect([-50, -30].map(input => getGateOutput(input, { threshold: -40, depth: 20 }))).toEqual([-70, -30]);
});
