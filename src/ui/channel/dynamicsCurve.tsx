const SIZE = 200;
const MIN_DB = -90;
const MAX_DB = 6;
const toPosition = (db: number) => (Math.min(MAX_DB, Math.max(MIN_DB, db)) - MIN_DB) / (MAX_DB - MIN_DB) * SIZE;
const INPUTS = Array.from({ length: 97 }, (_, i) => MIN_DB + i);

const toPoints = (getOutput: (input: number) => number) =>
  INPUTS.map(input => `${toPosition(input).toFixed(1)},${(SIZE - toPosition(getOutput(input))).toFixed(1)}`).join(' ');

/** Output over input level in dB */
function DynamicsCurve({ getOutput, getNominal, active, color }: {
  getOutput: (input: number) => number,
  /** curve to compare with, as a thin dotted line */
  getNominal?: (input: number) => number,
  active: boolean,
  color: string
}) {
  const lineColor = active ? color : '#777';
  return (
    <svg className='dynamics-curve' viewBox={`0 0 ${SIZE} ${SIZE}`}>
      {[-60, -40, -20, 0].map(db => <g key={db} stroke='#33373d'>
        <line x1={toPosition(db)} x2={toPosition(db)} y1={0} y2={SIZE} />
        <line y1={SIZE - toPosition(db)} y2={SIZE - toPosition(db)} x1={0} x2={SIZE} />
      </g>)}
      <line x1={0} y1={SIZE} x2={SIZE} y2={0} stroke='#555' strokeDasharray='4 4' />
      {getNominal && <polyline data-testid='nominal-curve' points={toPoints(getNominal)} fill='none' stroke={lineColor} strokeOpacity={0.8} strokeWidth={1.5} strokeDasharray='2 4' />}
      <polyline points={toPoints(getOutput)} fill='none' stroke={lineColor} strokeWidth={3} />
    </svg>
  );
}

export default DynamicsCurve;
