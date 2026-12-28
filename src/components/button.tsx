import { PointerEvent, ReactNode, useRef } from 'react';

/**
 * Console button with LED.
 *
 * It reacts when the finger is lifted inside of the button. This does not use `onClick`,
 * because browsers send no click for a tap while another finger is on the screen, e.g. on a fader.
 */
function Button({ children, onPress, lit, color = 'white', blink, disabled, label, className = '' }: {
  children: ReactNode,
  onPress: () => void,
  /** LED state, leave it out for buttons without a state */
  lit?: boolean,
  color?: 'white' | 'red' | 'green' | 'yellow' | 'teal',
  blink?: boolean,
  disabled?: boolean,
  /** full name, if the visible text is not clear enough */
  label?: string,
  className?: string
}) {
  const pressedBy = useRef<number | null>(null);

  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (pressedBy.current !== e.pointerId) return;
    pressedBy.current = null;
    const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect();
    if (e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom) onPress();
  };

  return (
    <button
      type='button'
      className={`button led-${color} ${lit ? 'lit' : ''} ${blink ? 'blink' : ''} ${className}`}
      disabled={disabled}
      aria-pressed={lit}
      aria-label={label}
      title={label}
      onPointerDown={e => { if (e.button === 0) pressedBy.current = e.pointerId; }}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { pressedBy.current = null; }}
      // detail is 0 for keyboard and screen readers, which send no pointer events
      onClick={e => { if (e.detail === 0) onPress(); }}
    >
      {children}
    </button>
  );
}

export default Button;
