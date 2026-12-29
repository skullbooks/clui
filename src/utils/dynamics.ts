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

/**
 * Gain reduction for a level above the threshold. Measured with a real Ui24R: the mixer does not divide the dB by the
 * ratio, but the amplitude above the threshold. So the reduction never gets larger than the ratio itself, e.g. 6 dB for 2:1.
 * The curve in the Soundcraft app looks steeper.
 */
export const getReductionDB = (over: number, ratio: number) => over <= 0 ? 0 : over - 20 * Math.log10(1 + (10 ** (over / 20) - 1) / ratio);

interface CompressorCurve { threshold: number, ratio: number, makeup: number, softKnee: boolean }

/** Level above the threshold in dB, rounded off for the soft knee. The shape of the knee is an estimate. */
function getOver(input: number, { threshold, softKnee }: CompressorCurve): number {
  const over = input - threshold;
  return softKnee && Math.abs(over) < KNEE_DB / 2 ? (over + KNEE_DB / 2) ** 2 / (2 * KNEE_DB) : Math.max(0, over);
}

/** Output level of the compressor for an input level, everything in dB */
export const getCompressorOutput = (input: number, curve: CompressorCurve) => input + curve.makeup - getReductionDB(getOver(input, curve), curve.ratio);

/** What the ratio normally means, and what the Soundcraft app shows: 2 dB more at the input are 1 dB more at the output for 2:1 */
export const getNominalOutput = (input: number, curve: CompressorCurve) => input + curve.makeup - getOver(input, curve) * (1 - 1 / curve.ratio);

/** Output level of the gate for an input level, everything in dB */
export const getGateOutput = (input: number, { threshold, depth }: { threshold: number, depth: number }) =>
  input >= threshold ? input : input - depth;
