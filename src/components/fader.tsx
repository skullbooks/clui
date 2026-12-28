import { useRef } from 'react';
import { DBToFaderValue } from 'soundcraft-ui-connection';
import { useDrag } from '../hooks/useDrag';
import { getKeyPosition, toPosition } from '../utils/position';

const SCALE = [10, 5, 0, -5, -10, -20, -30, -40, -60, -Infinity].map(db => ({
  position: DBToFaderValue(db),
  label: (db === -Infinity) ? '∞' : `${Math.abs(db)}`,
  isUnity: db === 0,
}));

/** Vertical fader. Only the cap can be moved: touching the track does nothing. */
function Fader({ label, text, value, onChange }: {
  /** full name for accessibility and tests */
  label: string,
  /** formatted value */
  text: string,
  /** position between 0 and 1 */
  value: number,
  onChange: (value: number) => void
}) {
  // has the height of the way the cap can move
  const travel = useRef<HTMLDivElement>(null);
  const drag = useDrag(
    () => ({ value, height: travel.current!.clientHeight }),
    (start, _, dy) => onChange(toPosition(start.value - dy / start.height))
  );

  return (
    <div className='fader'>
      <div className='fader-travel' ref={travel}>
        {SCALE.map(({ position, label, isUnity }) =>
          <div key={position} className={isUnity ? 'fader-mark unity' : 'fader-mark'} style={{ bottom: `${position * 100}%` }}>{label}</div>)}
        <div className='fader-track'><div className='fader-level' style={{ height: `${value * 100}%` }} /></div>
        <div
          className='fader-cap'
          style={{ bottom: `${value * 100}%` }}
          role='slider'
          tabIndex={0}
          aria-label={label}
          aria-orientation='vertical'
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(value * 100)}
          aria-valuetext={text}
          onKeyDown={e => {
            const position = getKeyPosition(e.key, value);
            if (position === null) return;
            e.preventDefault();
            onChange(position);
          }}
          {...drag}
        />
      </div>
    </div>
  );
}

export default Fader;
