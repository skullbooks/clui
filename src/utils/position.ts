/** Step for one press of an arrow key */
const KEY_STEPS: Record<string, number> = { ArrowUp: 0.01, ArrowRight: 0.01, ArrowDown: -0.01, ArrowLeft: -0.01 };

/** Limit the position of a knob or fader to 0..1, without endless decimals */
export function toPosition(value: number): number {
  return Math.round(Math.min(1, Math.max(0, value)) * 1e5) / 1e5;
}

/** New position after a key press, `null` if the key has no function */
export function getKeyPosition(key: string, value: number): number | null {
  return (key in KEY_STEPS) ? toPosition(value + KEY_STEPS[key]) : null;
}
