import { KeyboardEvent } from 'react';
import { useDrag } from '../hooks/useDrag';

/** Drag distance in pixels for the full range */
const DRAG_RANGE = 300;
const KEY_STEPS: Record<string, number> = { ArrowUp: 0.01, ArrowRight: 0.01, ArrowDown: -0.01, ArrowLeft: -0.01 };

const LED_COUNT = 25;
const LEDS = Array.from({ length: LED_COUNT }, (_, i) => {
  const position = i / (LED_COUNT - 1);
  const angle = (position * 270 - 225) * Math.PI / 180;
  return { position, x: 60 + 52 * Math.cos(angle), y: 60 + 52 * Math.sin(angle) };
});

/** Rotary control with a ring of LEDs. Drag up or right to increase. */
function LedKnob({ label, caption, text, value, onChange, color, center, resetValue }: {
  /** full name for accessibility and tests */
  label: string,
  caption: string,
  /** formatted value */
  text: string,
  /** position between 0 and 1 */
  value: number,
  onChange: (value: number) => void,
  color: string,
  /** light the LEDs from the center instead of from the left */
  center?: boolean,
  /** position to set on double tap */
  resetValue?: number
}) {
  const change = (next: number) => onChange(Math.min(1, Math.max(0, next)));
  const drag = useDrag(
    () => value,
    (start, dx, dy) => change(start + (dx - dy) / DRAG_RANGE),
    resetValue === undefined ? undefined : () => change(resetValue)
  );

  const onKeyDown = (e: KeyboardEvent) => {
    const step = KEY_STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    change(value + step);
  };

  const origin = center ? 0.5 : 0;
  const tolerance = 0.5 / (LED_COUNT - 1);
  const isLit = (position: number) =>
    position >= Math.min(origin, value) - tolerance && position <= Math.max(origin, value) + tolerance;

  return (
    <div
      className='led-knob'
      role='slider'
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={text}
      onKeyDown={onKeyDown}
      {...drag}
    >
      <svg viewBox='0 0 120 120'>
        {LEDS.map(({ position, x, y }) => <circle key={position} cx={x} cy={y} r={3.5} fill={isLit(position) ? color : '#3a3d42'} />)}
        <circle cx={60} cy={60} r={42} fill='#2b2e33' stroke='#4a4e55' strokeWidth={2} />
        <text x={60} y={65} textAnchor='middle' fill='#f0f0f0' fontSize={15} fontWeight='bold'>{text}</text>
      </svg>
      <div>{caption}</div>
    </div>
  );
}

export default LedKnob;
