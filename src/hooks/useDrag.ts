import { PointerEvent, useRef } from 'react';

const DOUBLE_TAP_MS = 300;
/** A tap is never perfectly still */
const MIN_DISTANCE = 4;

/**
 * Drag handling for touch and mouse. Each element follows one finger, several elements can be
 * dragged at the same time. The distance is relative to the start, so that touching a control
 * never makes its value jump. Elements need `touch-action: none` in CSS.
 *
 * @param getStart returns the value at the start of the drag
 * @param onDrag gets this value and the distance in pixels
 */
export function useDrag<T>(getStart: () => T, onDrag: (start: T, dx: number, dy: number) => void, onDoubleTap?: () => void) {
  const drag = useRef<{ pointerId: number, x: number, y: number, start: T, moved: boolean } | null>(null);
  const lastTap = useRef(-Infinity);

  const onPointerEnd = (e: PointerEvent<Element>) => {
    if (drag.current?.pointerId !== e.pointerId) return;
    lastTap.current = drag.current.moved ? -Infinity : e.timeStamp;
    drag.current = null;
  };

  return {
    onPointerDown: (e: PointerEvent<Element>) => {
      if (drag.current) return;
      if (onDoubleTap && e.timeStamp - lastTap.current < DOUBLE_TAP_MS) {
        lastTap.current = -Infinity;
        onDoubleTap();
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, start: getStart(), moved: false };
    },
    onPointerMove: (e: PointerEvent<Element>) => {
      const current = drag.current;
      if (current?.pointerId !== e.pointerId) return;
      const dx = e.clientX - current.x;
      const dy = e.clientY - current.y;
      if (!current.moved && Math.hypot(dx, dy) < MIN_DISTANCE) return;
      current.moved = true;
      onDrag(current.start, dx, dy);
    },
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  };
}
