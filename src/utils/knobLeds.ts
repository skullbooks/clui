/**
 * How the LED ring of a knob shows its value:
 * - `fill`: from the low end up to the value, also for high-pass filters
 * - `fillFromTop`: from the high end down to the value, for low-pass filters
 * - `center`: from the middle to the value, for values that can be negative
 * - `point`: 2-3 LEDs at the value, for frequencies
 * - `width`: from the middle to both sides, narrower with higher values, for Q
 */
export type LedMode = 'fill' | 'fillFromTop' | 'center' | 'point' | 'width';

export const LED_COUNT = 25;
const STEP = 1 / (LED_COUNT - 1);

/** @param index LED from left to right, @param value position of the knob between 0 and 1 */
export function isLedLit(mode: LedMode, index: number, value: number): boolean {
  const position = index * STEP;
  switch (mode) {
    case 'fill':
      return position <= value + STEP / 2;
    case 'fillFromTop':
      return position >= value - STEP / 2;
    case 'center':
      return position >= Math.min(0.5, value) - STEP / 2 && position <= Math.max(0.5, value) + STEP / 2;
    case 'point':
      return Math.abs(position - value) <= STEP * 1.25;
    case 'width':
      return Math.abs(position - 0.5) <= (1 - value) / 2 + STEP / 4;
  }
}
