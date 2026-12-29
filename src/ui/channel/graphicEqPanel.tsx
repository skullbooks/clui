import { faderValueToFrequency, SoundcraftUI } from 'soundcraft-ui-connection';
import { useRef } from 'react';
import Button from '../../components/button';
import Knob from '../../components/knob';
import { useDrag } from '../../hooks/useDrag';
import { useParam, useSwitch } from '../../hooks/useParam';
import { formatDB } from '../../utils/dynamics';
import { formatFrequency } from '../../utils/format';
import { getKeyPosition, toPosition } from '../../utils/position';
import { Spectrum, SpectrumButton } from './spectrum';

const BANDS = ['20', '25', '31', '40', '50', '63', '80', '100', '125', '160', '200', '250', '315', '400', '500', '630', '800', '1k', '1.25k', '1.6k', '2k',
  '2.5k', '3.15k', '4k', '5k', '6.3k', '8k', '10k', '12.5k', '16k', '20k'];
const RANGE_DB = 15;

function Band({ mixer, path, frequency }: { mixer: SoundcraftUI, path: string, frequency: string }) {
  const [value, setValue] = useParam(mixer, path, 0.5);
  const track = useRef<HTMLDivElement>(null);
  const drag = useDrag(
    () => ({ value, height: track.current!.clientHeight }),
    (start, _, dy) => setValue(toPosition(start.value - dy / start.height)),
    () => setValue(0.5)
  );
  const db = (value - 0.5) * 2 * RANGE_DB;

  return (
    <div className={value === 0.5 ? 'geq-band' : 'geq-band changed'}>
      <small>{db.toFixed(1)}</small>
      <div className='geq-track' ref={track}>
        <div className='geq-level' style={{ bottom: `${Math.min(value, 0.5) * 100}%`, height: `${Math.abs(value - 0.5) * 100}%` }} />
        <div className='geq-cap' style={{ bottom: `${value * 100}%` }} role='slider' tabIndex={0} aria-label={`${frequency} Hz`}
          aria-orientation='vertical' aria-valuemin={-RANGE_DB} aria-valuemax={RANGE_DB} aria-valuenow={Math.round(db)} aria-valuetext={formatDB(db)}
          onKeyDown={e => {
            const position = getKeyPosition(e.key, value);
            if (position === null) return;
            e.preventDefault();
            setValue(position);
          }}
          {...drag} />
      </div>
      <strong>{frequency}</strong>
    </div>
  );
}

function FilterKnob({ mixer, path, name, offValue, leds }: { mixer: SoundcraftUI, path: string, name: string, offValue: number, leds: 'fill' | 'fillFromTop' }) {
  const [value, setValue] = useParam(mixer, path, offValue);
  const isOff = value === offValue;
  return <Knob medium label={name} caption={name} text={isOff ? 'OFF' : formatFrequency(faderValueToFrequency(value))} value={value} leds={isOff ? 'off' : leds}
    color='#ce93d8' resetValue={offValue} onChange={setValue} />;
}

/** 31 bands for AUX and master. The master has values for both sides, which are written together if they are linked. */
function GraphicEqPanel({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const isMaster = channelId === 'm';
  const [bypass, toggleBypass] = useSwitch(mixer, `${channelId}.eq.bypass`);
  const [side, bandPath] = isMaster ? ['.l', 'eq.peak.l'] : ['', 'eq.peak'];

  return (
    <section className='geq-panel' aria-label='Graphic EQ'>
      <div className='panel geq-side'>
        <strong>Graphic EQ</strong>
        <div className='button-row'>
          <SpectrumButton mixer={mixer} channelId={channelId} />
          <Button lit={!bypass} color='green' onPress={toggleBypass}>EQ ON</Button>
        </div>
        <div className='button-row'>
          <FilterKnob mixer={mixer} path={`${channelId}.eq.hpf${side}`} name='HPF' offValue={0} leds='fill' />
          <FilterKnob mixer={mixer} path={`${channelId}.eq.lpf${side}`} name='LPF' offValue={1} leds='fillFromTop' />
        </div>
      </div>
      <div className='panel geq-bands'>
        <Spectrum mixer={mixer} channelId={channelId} />
        {BANDS.map((frequency, i) => <Band key={frequency} mixer={mixer} path={`${channelId}.${bandPath}.${i}`} frequency={frequency} />)}
      </div>
    </section>
  );
}

export default GraphicEqPanel;
