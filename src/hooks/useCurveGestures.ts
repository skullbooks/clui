import { PointerEvent, RefObject, useRef, useState } from 'react';

/** A finger is never perfectly still */
const MIN_DISTANCE = 4;
/** Fingers cannot be closer, and small distances would change the value too fast. In pixels. */
const MIN_SPREAD = 40;

/** Point that can be moved with one finger, in the coordinates of the `viewBox` */
export interface CurvePoint {
  /** the same as `data-point` of its element */
  id: string;
  x: number;
  y: number;
  onMove: (x: number, y: number) => void;
  /** changed with two fingers: gets the value at the start, and how much the distance of the fingers has grown since then */
  spread?: { value: number, onChange: (start: number, scale: number) => void };
}

interface Finger {
  /** ID of the held point */
  point?: string;
  x: number;
  y: number;
  /** where the current gesture began, for the finger and for its point */
  start: { x: number, y: number, pointX: number, pointY: number };
  moved: boolean;
}

/**
 * Several points in a graph: each finger moves the point that it holds. If two fingers do not hold different points, they
 * change the `spread` of the held one, or of the one that is closest to their middle. Everything is relative to the start,
 * so nothing jumps, also when a finger is put down or lifted while another one stays.
 */
export function useCurveGestures(svg: RefObject<SVGSVGElement | null>, width: number, height: number, points: CurvePoint[]) {
  const fingers = useRef(new Map<number, Finger>());
  const pinch = useRef<{ id: string, distance: number, value: number } | null>(null);
  const [pinched, setPinched] = useState<string | null>(null);

  const getPoint = (id?: string) => points.find(point => point.id === id);
  const getScale = () => {
    const box = svg.current!.getBoundingClientRect();
    return { x: width / box.width, y: height / box.height, left: box.left, top: box.top };
  };
  const getDistance = () => {
    const [a, b] = [...fingers.current.values()];
    return Math.max(MIN_SPREAD, Math.hypot(a.x - b.x, a.y - b.y));
  };

  /** Point for a gesture with two fingers */
  const findPinched = (): CurvePoint | undefined => {
    if (fingers.current.size !== 2) return undefined;
    const [a, b] = [...fingers.current.values()];
    if (a.point && b.point && a.point !== b.point) return undefined;
    const held = getPoint(a.point ?? b.point);
    if (held) return held;
    const scale = getScale();
    const middle = { x: ((a.x + b.x) / 2 - scale.left) * scale.x, y: ((a.y + b.y) / 2 - scale.top) * scale.y };
    // the frequency counts more, because fingers beside a band are rarely at its height
    const toDistance = ({ x, y }: CurvePoint) => Math.hypot(x - middle.x, (y - middle.y) / 3);
    return points.filter(({ spread }) => spread).sort((p, q) => toDistance(p) - toDistance(q))[0];
  };

  /** Begin again from the current values whenever the number of fingers changes */
  const restart = () => {
    fingers.current.forEach(finger => {
      const point = getPoint(finger.point);
      finger.start = { x: finger.x, y: finger.y, pointX: point?.x ?? 0, pointY: point?.y ?? 0 };
    });
    const point = findPinched();
    pinch.current = point?.spread ? { id: point.id, distance: getDistance(), value: point.spread.value } : null;
    setPinched(pinch.current?.id ?? null);
  };

  const onPointerEnd = (e: PointerEvent<SVGSVGElement>) => {
    if (fingers.current.delete(e.pointerId)) restart();
  };

  const handlers = {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const point = (e.target as Element).closest<SVGElement>('[data-point]')?.dataset.point;
      const isFree = [...fingers.current.values()].every(finger => finger.point !== point);
      const { clientX: x, clientY: y } = e;
      fingers.current.set(e.pointerId, { point: isFree ? point : undefined, x, y, start: { x, y, pointX: 0, pointY: 0 }, moved: false });
      restart();
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const finger = fingers.current.get(e.pointerId);
      if (!finger) return;
      finger.x = e.clientX;
      finger.y = e.clientY;
      if (pinch.current) {
        const { id, value, distance } = pinch.current;
        getPoint(id)?.spread?.onChange(value, getDistance() / distance);
        return;
      }
      const { start } = finger;
      const [dx, dy] = [e.clientX - start.x, e.clientY - start.y];
      if (!finger.moved && Math.hypot(dx, dy) < MIN_DISTANCE) return;
      finger.moved = true;
      const scale = getScale();
      getPoint(finger.point)?.onMove(start.pointX + dx * scale.x, start.pointY + dy * scale.y);
    },
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  };

  return { handlers, pinched };
}
