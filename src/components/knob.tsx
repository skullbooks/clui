import { useDrag } from '../hooks/useDrag';
import { isLedLit, LED_COUNT, LedMode } from '../utils/knobLeds';
import { getKeyPosition, toPosition } from '../utils/position';

/** Drag distance in pixels for the full range */
const DRAG_RANGE = 300;

const LEDS = Array.from({ length: LED_COUNT }, (_, i) => {
  const angle = (i / (LED_COUNT - 1) * 270 - 225) * Math.PI / 180;
  return { x: 60 + 52 * Math.cos(angle), y: 60 + 52 * Math.sin(angle) };
});

/** Rotary control with a ring of LEDs. Drag up or right to increase. */
function Knob({ label, caption, text, value, onChange, color = 'var(--led-blue)', leds = 'fill', resetValue, small, medium, disabled }: {
  /** full name for accessibility and tests */
  label: string,
  /** visible text below the knob */
  caption?: string,
  /** formatted value */
  text: string,
  /** position between 0 and 1 */
  value: number,
  onChange: (value: number) => void,
  color?: string,
  /** how the LEDs show the value, `off` for a function that is switched off */
  leds?: LedMode | 'off',
  /** position to set on double tap */
  resetValue?: number,
  /** size for the channel strip */
  small?: boolean,
  /** size for the channel view */
  medium?: boolean,
  disabled?: boolean
}) {
  const drag = useDrag(
    () => value,
    (start, dx, dy) => onChange(toPosition(start + (dx - dy) / DRAG_RANGE)),
    resetValue === undefined ? undefined : () => onChange(resetValue)
  );

  const isLit = (index: number) => !disabled && leds !== 'off' && isLedLit(leds, index, value);

  return (
    <div
      className={`knob ${small ? 'small' : medium ? 'medium' : ''}`}
      role='slider'
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-disabled={disabled}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={text}
      onKeyDown={e => {
        const position = getKeyPosition(e.key, value);
        if (position === null || disabled) return;
        e.preventDefault();
        onChange(position);
      }}
      {...(disabled ? {} : drag)}
    >
      <svg viewBox='0 0 120 120'>
        {LEDS.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r={small || medium ? 4.5 : 3.5} className='knob-led' style={isLit(i) ? { fill: color } : undefined} />)}
        <circle cx={60} cy={60} r={42} className='knob-cap' />
        <text x={60} y={small ? 68 : 66} textAnchor='middle' fontSize={small ? 23 : medium ? 18 : 15}>{text}</text>
      </svg>
      {caption && <div>{caption}</div>}
    </div>
  );
}

export default Knob;
