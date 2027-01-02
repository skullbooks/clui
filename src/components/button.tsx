import { PointerEvent, ReactNode, useEffect, useRef, useState } from 'react';

const HOLD_MS = 800;

/**
 * Lets all buttons blink together: each animation starts with a full second of the clock of the computer, so it is the same in
 * all windows. Aligns the running ones, too, because the clock may have been corrected since they started.
 */
function alignBlinking() {
  // the time of an animation counts from the start of the page, like performance.now()
  const startTime = (performance.now() - Date.now()) % 1000;
  for (const animation of document.getAnimations()) {
    if (animation instanceof CSSAnimation && animation.animationName === 'blink') animation.startTime = startTime;
  }
}

/**
 * Console button with LED.
 *
 * It reacts when the finger is lifted inside of the button, or at once with `immediate`. This does not use `onClick`,
 * because browsers send no click for a tap while another finger is on the screen, e.g. on a fader.
 */
function Button({ children, onPress, lit, color = 'white', blink, disabled, label, hold, immediate, className = '' }: {
  children: ReactNode,
  onPress: () => void,
  /** LED state, leave it out for buttons without a state */
  lit?: boolean,
  color?: 'white' | 'red' | 'green' | 'yellow' | 'teal',
  blink?: boolean,
  disabled?: boolean,
  /** full name, if the visible text is not clear enough */
  label?: string,
  /** must be held for a moment, for functions that can do harm */
  hold?: boolean,
  /** reacts when the finger touches it, for functions where the time matters */
  immediate?: boolean,
  className?: string
}) {
  const pressedBy = useRef<number | null>(null);
  const [isHolding, setIsHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(holdTimer.current), []);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    if (immediate) {
      onPress();
      return;
    }
    pressedBy.current = e.pointerId;
    if (!hold) return;
    setIsHolding(true);
    holdTimer.current = setTimeout(() => {
      if (pressedBy.current === null) return;
      release();
      onPress();
    }, HOLD_MS);
  };

  const release = () => {
    pressedBy.current = null;
    clearTimeout(holdTimer.current);
    setIsHolding(false);
  };

  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (pressedBy.current !== e.pointerId) return;
    release();
    if (hold) return;
    const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect();
    if (e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom) onPress();
  };

  return (
    <button
      type='button'
      className={`button led-${color} ${lit ? 'lit' : ''} ${blink ? 'blink' : ''} ${isHolding ? 'holding' : ''} ${className}`}
      disabled={disabled}
      aria-pressed={lit}
      aria-label={label}
      title={label}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={release}
      onPointerLeave={e => { if (hold && pressedBy.current === e.pointerId) release(); }}
      onAnimationStart={e => { if (e.animationName === 'blink') alignBlinking(); }}
      // detail is 0 for keyboard and screen readers, which send no pointer events
      onClick={e => { if (e.detail === 0) onPress(); }}
    >
      {children}
    </button>
  );
}

export default Button;
