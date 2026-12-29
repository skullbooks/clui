import { useRef } from 'react';
import { faderValueToFrequency, frequencyToFaderValue } from 'soundcraft-ui-connection';
import { CurvePoint, useCurveGestures } from '../../hooks/useCurveGestures';
import { toDeEsserFrequency } from '../../utils/dynamics';

const WIDTH = 1000;
const HEIGHT = 380;
/** The band gain goes to 20 dB, leave some space for the touch points */
const RANGE_DB = 24;
const FREQUENCY_LINES = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
const GAIN_LINES = [-20, -10, 0, 10, 20];
const CURVE_POINTS = Array.from({ length: 251 }, (_, i) => faderValueToFrequency(i / 250));

const toX = (hz: number) => frequencyToFaderValue(hz) * WIDTH;
const toY = (db: number) => (0.5 - db / (2 * RANGE_DB)) * HEIGHT;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export interface CurveBand {
  number: number;
  color: string;
  frequency: number;
  gainDB: number;
  q: number;
  onChange: (frequency: number, gainDB: number) => void;
  onChangeQ: (q: number) => void;
}

/** Values of the mixer from 0 to 1 */
export interface CurveDeEsser {
  color: string;
  frequency: number;
  threshold: number;
  ratio: number;
  onChange: (frequency: number, threshold: number) => void;
}

const MIN_Q = 0.05;
const MAX_Q = 15;
/** Range of the de-esser on the frequency axis, and the width of its hill like in the Soundcraft app */
const [DE_ESSER_MIN, DE_ESSER_MAX] = [0, 1].map(value => toX(toDeEsserFrequency(value)));
const HILL_WIDTH = toX(5000) - toX(2000);

/** Touch point of a band or of the de-esser */
function Point({ label, color, x, y, note }: { label: string, color: string, x: number, y: number, note?: string }) {
  return (
    <g className='eq-point' data-testid={`eq-point-${label}`} data-point={label} transform={`translate(${x} ${y})`}>
      {/* larger than it looks, to be easy to hit */}
      <circle r={36} fill='transparent' />
      <circle r={19} fill={color} fillOpacity={0.35} stroke={color} strokeWidth={note ? 5 : 3} />
      <text y={6} textAnchor='middle' fill='#fff' fontSize={17} fontWeight='bold'>{label}</text>
      {note && <text y={y < 60 ? 48 : -30} textAnchor='middle' fill='#fff' fontSize={18} fontWeight='bold'>{note}</text>}
    </g>
  );
}

/**
 * Frequency response with one touch point per band: left/right is frequency, up/down is gain. Two fingers change the Q of
 * the held band, or of the band between them.
 */
function EqCurve({ bands, deEsser, getGainDB, active }: {
  bands: CurveBand[],
  /** only while it is on */
  deEsser?: CurveDeEsser | null,
  /** total gain at a frequency */
  getGainDB: (hz: number) => number,
  active: boolean
}) {
  const svg = useRef<SVGSVGElement>(null);
  const deEsserX = deEsser ? toX(toDeEsserFrequency(deEsser.frequency)) : 0;
  // always in the lower half, where it does not cover the bands
  const deEsserY = deEsser ? (1 - deEsser.threshold / 2) * HEIGHT : 0;

  const points: CurvePoint[] = bands.map(({ number, frequency, gainDB, q, onChange, onChangeQ }) => ({
    id: `${number}`, x: toX(frequency), y: toY(gainDB),
    onMove: (x, y) => onChange(faderValueToFrequency(clamp(x / WIDTH, 0, 1)), clamp((0.5 - y / HEIGHT) * 2 * RANGE_DB, -20, 20)),
    // the bell gets wider with the fingers, a high Q is narrow
    spread: { value: q, onChange: (start, scale) => onChangeQ(clamp(start / scale, MIN_Q, MAX_Q)) },
  }));
  if (deEsser) {
    points.push({
      id: 'D', x: deEsserX, y: deEsserY,
      onMove: (x, y) => deEsser.onChange(clamp((x - DE_ESSER_MIN) / (DE_ESSER_MAX - DE_ESSER_MIN), 0, 1), clamp(2 * (1 - y / HEIGHT), 0, 1)),
    });
  }
  const { handlers, pinched } = useCurveGestures(svg, WIDTH, HEIGHT, points);

  const line = CURVE_POINTS.map(hz => `${toX(hz).toFixed(1)},${clamp(toY(getGainDB(hz)), -10, HEIGHT + 10).toFixed(1)}`).join(' ');
  const color = active ? '#4fc3f7' : '#777';

  return (
    <svg ref={svg} className='eq-curve' viewBox={`0 0 ${WIDTH} ${HEIGHT}`} {...handlers}>
      {FREQUENCY_LINES.map(hz => <g key={hz}>
        <line x1={toX(hz)} x2={toX(hz)} y1={0} y2={HEIGHT} stroke='#33373d' />
        <text x={toX(hz) - 4} y={HEIGHT - 6} textAnchor='end' fill='#888' fontSize={13}>{hz < 1000 ? hz : `${hz / 1000}k`}</text>
      </g>)}
      {GAIN_LINES.map(db => <g key={db}>
        <line x1={0} x2={WIDTH} y1={toY(db)} y2={toY(db)} stroke={db === 0 ? '#666' : '#33373d'} />
        <text x={4} y={toY(db) - 4} fill='#888' fontSize={13}>{db > 0 ? `+${db}` : db}</text>
      </g>)}
      {/* The hill is higher with a higher threshold, and stronger with a higher ratio. It is no exact curve, because the reduction depends on the signal. */}
      {deEsser && <g data-testid='de-esser' stroke={deEsser.color} strokeOpacity={0.6} strokeWidth={2}>
        <line x1={deEsserX} x2={deEsserX} y1={0} y2={HEIGHT} strokeDasharray='10 10' />
        <path d={`M ${deEsserX - HILL_WIDTH} ${HEIGHT} Q ${deEsserX} ${(1 - deEsser.threshold) * HEIGHT} ${deEsserX + HILL_WIDTH} ${HEIGHT}`}
          fill={deEsser.color} fillOpacity={0.08 + 0.3 * (1 - deEsser.ratio)} />
      </g>}
      <polygon points={`0,${toY(0)} ${line} ${WIDTH},${toY(0)}`} fill={color} fillOpacity={0.15} />
      <polyline points={line} fill='none' stroke={color} strokeWidth={3} />
      {bands.map(({ number, color, frequency, gainDB, q }) =>
        <Point key={number} label={`${number}`} color={color} x={toX(frequency)} y={toY(gainDB)} note={pinched === `${number}` ? `Q ${q.toFixed(2)}` : undefined} />)}
      {deEsser && <Point label='D' color={deEsser.color} x={deEsserX} y={deEsserY} />}
    </svg>
  );
}

export default EqCurve;
