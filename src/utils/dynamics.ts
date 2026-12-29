/** Conversions from the values of the mixer (0 to 1) to real units, same as in the Soundcraft app */

const curve = (value: number) => 1 - (1 - value) ** 2;

export const toThresholdDB = (value: number) => 96 * value - 90;
export const toRatio = (value: number) => 1 / value;
export const toMakeupDB = (value: number) => 72 * value - 24;
export const toCompAttackMs = (value: number) => 400 ** curve(value);
export const toCompReleaseMs = (value: number) => 10 * 200 ** curve(value);

export const toGateAttackMs = toCompAttackMs;
export const toGateReleaseMs = (value: number) => 5 * 400 ** curve(value);
export const toGateHoldMs = (value: number) => 2000 ** curve(value);
export const toGateDepthDB = (value: number) => 60 - 60 * value;

export const toDeEsserFrequency = (value: number) => 2000 * 7.5 ** value;

export const formatDB = (db: number) => `${db > 0 ? '+' : ''}${db.toFixed(1)} dB`;
export const formatRatio = (ratio: number) => ratio > 60 ? '∞ : 1' : `${ratio.toFixed(ratio < 10 ? 1 : 0)} : 1`;
export const formatMs = (ms: number) => ms < 1000 ? `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;

const KNEE_DB = 12;

/** Output level of the compressor for an input level, everything in dB */
export function getCompressorOutput(input: number, { threshold, ratio, makeup, softKnee }: { threshold: number, ratio: number, makeup: number, softKnee: boolean }): number {
  const over = input - threshold;
  const slope = 1 / ratio - 1;
  if (softKnee && Math.abs(over) < KNEE_DB / 2) return input + makeup + slope * (over + KNEE_DB / 2) ** 2 / (2 * KNEE_DB);
  return input + makeup + (over > 0 ? slope * over : 0);
}

/** Output level of the gate for an input level, everything in dB */
export const getGateOutput = (input: number, { threshold, depth }: { threshold: number, depth: number }) =>
  input >= threshold ? input : input - depth;
