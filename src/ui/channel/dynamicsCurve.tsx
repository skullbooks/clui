const SIZE = 200;
const MIN_DB = -90;
const MAX_DB = 6;
const toPosition = (db: number) => (Math.min(MAX_DB, Math.max(MIN_DB, db)) - MIN_DB) / (MAX_DB - MIN_DB) * SIZE;
const LINES = [-60, -40, -20, -10, 0];
const OUTPUT_LABELS = [-60, -20, -10, 0];
const INPUT_LABELS = [-60, -20, 0]; // no space for -10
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
      {LINES.map(db => <g key={db} stroke='#33373d'>
        <line x1={toPosition(db)} x2={toPosition(db)} y1={0} y2={SIZE} />
        <line y1={SIZE - toPosition(db)} y2={SIZE - toPosition(db)} x1={0} x2={SIZE} />
      </g>)}
      <g fill='#999' fontSize={12.5}>
        {OUTPUT_LABELS.map(db => <text key={db} x={4} y={SIZE - toPosition(db) - 2.5}>{db}</text>)}
        {INPUT_LABELS.map(db => <text key={db} x={toPosition(db) - 3} y={SIZE - 4} textAnchor='end'>{db}</text>)}
      </g>
      <line x1={0} y1={SIZE} x2={SIZE} y2={0} stroke='#555' strokeDasharray='4 4' />
      {getNominal && <polyline data-testid='nominal-curve' points={toPoints(getNominal)} fill='none' stroke={lineColor} strokeOpacity={0.8} strokeWidth={1.5} strokeDasharray='2 4' />}
      <polyline points={toPoints(getOutput)} fill='none' stroke={lineColor} strokeWidth={3} />
    </svg>
  );
}

export default DynamicsCurve;
