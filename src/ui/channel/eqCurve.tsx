import { useRef } from 'react';
import { faderValueToFrequency, frequencyToFaderValue } from 'soundcraft-ui-connection';
import { useDrag } from '../../hooks/useDrag';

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
  onChange: (frequency: number, gainDB: number) => void;
}

function BandPoint({ band, getScale }: { band: CurveBand, getScale: () => { x: number, y: number } }) {
  const drag = useDrag(
    () => ({ position: frequencyToFaderValue(band.frequency), gainDB: band.gainDB }),
    (start, dx, dy) => {
      const scale = getScale();
      band.onChange(
        faderValueToFrequency(clamp(start.position + dx * scale.x / WIDTH, 0, 1)),
        clamp(start.gainDB - dy * scale.y / HEIGHT * 2 * RANGE_DB, -20, 20)
      );
    }
  );

  return (
    <g className='eq-point' data-testid={`eq-point-${band.number}`} transform={`translate(${toX(band.frequency)} ${toY(band.gainDB)})`} {...drag}>
      {/* larger than it looks, to be easy to hit */}
      <circle r={36} fill='transparent' />
      <circle r={19} fill={band.color} fillOpacity={0.35} stroke={band.color} strokeWidth={3} />
      <text y={6} textAnchor='middle' fill='#fff' fontSize={17} fontWeight='bold'>{band.number}</text>
    </g>
  );
}

/** Frequency response with one touch point per band: left/right is frequency, up/down is gain */
function EqCurve({ bands, getGainDB, active }: {
  bands: CurveBand[],
  /** total gain at a frequency */
  getGainDB: (hz: number) => number,
  active: boolean
}) {
  const svg = useRef<SVGSVGElement>(null);
  const getScale = () => {
    const { width, height } = svg.current!.getBoundingClientRect();
    return { x: WIDTH / width, y: HEIGHT / height };
  };

  const line = CURVE_POINTS.map(hz => `${toX(hz).toFixed(1)},${clamp(toY(getGainDB(hz)), -10, HEIGHT + 10).toFixed(1)}`).join(' ');
  const color = active ? '#4fc3f7' : '#777';

  return (
    <svg ref={svg} className='eq-curve' viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      {FREQUENCY_LINES.map(hz => <g key={hz}>
        <line x1={toX(hz)} x2={toX(hz)} y1={0} y2={HEIGHT} stroke='#33373d' />
        <text x={toX(hz) - 4} y={HEIGHT - 6} textAnchor='end' fill='#888' fontSize={13}>{hz < 1000 ? hz : `${hz / 1000}k`}</text>
      </g>)}
      {GAIN_LINES.map(db => <g key={db}>
        <line x1={0} x2={WIDTH} y1={toY(db)} y2={toY(db)} stroke={db === 0 ? '#666' : '#33373d'} />
        <text x={4} y={toY(db) - 4} fill='#888' fontSize={13}>{db > 0 ? `+${db}` : db}</text>
      </g>)}
      <polygon points={`0,${toY(0)} ${line} ${WIDTH},${toY(0)}`} fill={color} fillOpacity={0.15} />
      <polyline points={line} fill='none' stroke={color} strokeWidth={3} />
      {bands.map(band => <BandPoint key={band.number} band={band} getScale={getScale} />)}
    </svg>
  );
}

export default EqCurve;
