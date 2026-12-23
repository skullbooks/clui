/** Shape of the EQ for the display. Standard filter formulas, the mixer may differ slightly. */

const SAMPLE_RATE = 48000;

/** Gain in dB of a bell filter at frequency `hz` (biquad from the Audio EQ Cookbook) */
export function bellGainDB(hz: number, frequency: number, q: number, gainDB: number): number {
  if (gainDB === 0) return 0;
  const a = 10 ** (gainDB / 40);
  const w0 = 2 * Math.PI * frequency / SAMPLE_RATE;
  const alpha = Math.sin(w0) / (2 * q);
  const middle = -2 * Math.cos(w0);
  return magnitudeDB(hz, [1 + alpha * a, middle, 1 - alpha * a]) - magnitudeDB(hz, [1 + alpha / a, middle, 1 - alpha / a]);
}

function magnitudeDB(hz: number, [c0, c1, c2]: number[]): number {
  const w = 2 * Math.PI * hz / SAMPLE_RATE;
  const re = c0 + c1 * Math.cos(w) + c2 * Math.cos(2 * w);
  const im = c1 * Math.sin(w) + c2 * Math.sin(2 * w);
  return 10 * Math.log10(re * re + im * im);
}

/** Gain in dB of a high-pass filter (Butterworth) with a slope in dB per octave */
export function highPassGainDB(hz: number, frequency: number, slope: number): number {
  return -10 * Math.log10(1 + (frequency / hz) ** (slope / 3));
}

/** Gain in dB of a low-pass filter (Butterworth) with a slope in dB per octave */
export function lowPassGainDB(hz: number, frequency: number, slope: number): number {
  return -10 * Math.log10(1 + (hz / frequency) ** (slope / 3));
}
