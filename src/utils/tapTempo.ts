import { FX_COUNT } from '../statics/channelFeatures';
import { MixerState } from './muteState';

/** Longest pause between two taps in ms */
const MAX_GAP = 3100;
const MIN_TAPS = 3;
/** Older taps are forgotten, so that the tempo can change */
const MAX_TAPS = 6;

/** Calculates the tempo from taps, with the same limits as the Soundcraft app */
export class TapTempo {
  private taps: number[] = [];

  /** @returns beats per minute, or `null` until there are enough taps */
  tap(time: number): number | null {
    const last = this.taps.at(-1);
    if (last !== undefined && time - last > MAX_GAP) this.taps = [];
    this.taps = [...this.taps, time].slice(-MAX_TAPS);
    if (this.taps.length < MIN_TAPS) return null;

    const bpm = Math.round(60_000 * (this.taps.length - 1) / (time - this.taps[0]));
    return Math.min(400, Math.max(20, bpm));
  }
}

/** Effect type of an FX bus that is a delay */
const DELAY = 1;

/** Tempo values that a tap changes: the ones of all delays, or only of one FX bus. Empty if there is no delay. */
export const getTempoPaths = (state: MixerState, fx: number | null): string[] =>
  Array.from({ length: FX_COUNT }, (_, i) => i)
    .filter(i => (fx === null || fx === i) && state[`f.${i}.fxtype`] === DELAY)
    .map(i => `f.${i}.bpm`);
