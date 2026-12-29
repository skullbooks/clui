import { ChannelEq, EqBand, EqFilter, faderValueToFrequency, faderValueToQ, frequencyToFaderValue, qToFaderValue, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import Knob from '../../components/knob';
import { useObservable } from '../../hooks/useObservable';
import { useParam, useSwitch } from '../../hooks/useParam';
import { getChannelFeatures } from '../../statics/channelFeatures';
import { formatDB } from '../../utils/dynamics';
import { bellGainDB, highPassGainDB, lowPassGainDB } from '../../utils/eqCurve';
import { formatFrequency } from '../../utils/format';
import { LedMode } from '../../utils/knobLeds';
import DeEsserColumn, { DE_ESSER_COLOR } from './deEsserColumn';
import EqCurve, { CurveDeEsser } from './eqCurve';
import { Spectrum, SpectrumButton } from './spectrum';

const BAND_COLORS = ['#ff5252', '#ffb300', '#66bb6a', '#42a5f5'];
const FILTER_COLOR = '#ce93d8';

/** Range of the filters. At the first value for HPF and the last for LPF the filter is off. */
const HPF_RANGE = [20, 1000];
const LPF_RANGE = [1000, 22050];
const SLOPES = [12, 24, 36] as const;

function useBand(band: EqBand) {
  return {
    band,
    color: BAND_COLORS[band.band - 1],
    frequency: useObservable(band.frequency$, 1000),
    q: useObservable(band.q$, 1),
    gain: useObservable(band.gain$, 0.5),
    gainDB: useObservable(band.gainDB$, 0),
  };
}

function BandKnobs({ band, color, frequency, q, gain, gainDB }: ReturnType<typeof useBand>) {
  const name = `Band ${band.band}`;
  return (
    <div className='eq-column' style={{ borderTopColor: color }}>
      <strong>{name}</strong>
      <div className='button-row'>
        <Knob medium label={`${name} Frequency`} caption='Freq' text={formatFrequency(frequency)} value={frequencyToFaderValue(frequency)} leds='point' color={color}
          onChange={value => band.setFrequency(faderValueToFrequency(value))} />
        <Knob medium label={`${name} Q`} caption='Q' text={q.toFixed(2)} value={qToFaderValue(q)} leds='width' color={color}
          onChange={value => band.setQ(faderValueToQ(value))} />
      </div>
      <Knob medium label={`${name} Gain`} caption='Gain' text={formatDB(gainDB)} value={gain} leds='center' resetValue={0.5} color={color}
        onChange={value => band.setGain(value)} />
    </div>
  );
}

/** Frequency with the slope beside it. The LEDs show the part of the spectrum that is cut off. */
function FilterControls({ name, leds, filter, frequency, slope, range, isOff }: {
  name: string, leds: LedMode, filter: EqFilter, frequency: number, slope: number, range: number[], isOff: boolean
}) {
  const [min, max] = range.map(frequencyToFaderValue);
  const knob = <Knob medium label={name} caption={name} text={isOff ? 'OFF' : formatFrequency(frequency)} color={FILTER_COLOR} leds={isOff ? 'off' : leds}
    value={(frequencyToFaderValue(frequency) - min) / (max - min)}
    onChange={value => filter.setFrequency(faderValueToFrequency(min + value * (max - min)))} />;

  return (
    <div className='filter-controls'>
      {knob}
      <div className='slopes' role='group' aria-label={`${name} slope`}>
        {SLOPES.map(value => <Button key={value} label={`${value} dB per octave`} lit={value === slope} onPress={() => filter.setSlope(value)}>{value}</Button>)}
        <small>dB/oct</small>
      </div>
    </div>
  );
}

/** De-esser for the graph, `null` while it is off */
function useDeEsser(mixer: SoundcraftUI, channelId: string): CurveDeEsser | null {
  const path = `${channelId}.deesser`;
  const [enabled] = useSwitch(mixer, `${path}.enabled`);
  const [frequency, setFrequency] = useParam(mixer, `${path}.freq`, 0);
  const [threshold, setThreshold] = useParam(mixer, `${path}.threshold`, 0);
  const [ratio] = useParam(mixer, `${path}.ratio`, 1);
  const onChange = (newFrequency: number, newThreshold: number) => {
    setFrequency(newFrequency);
    setThreshold(newThreshold);
  };
  return enabled ? { color: DE_ESSER_COLOR, frequency, threshold, ratio, onChange } : null;
}

/** @param hasLowPass only input channels have a low-pass filter, `eq.lpf` throws on all others */
function EqControl({ mixer, channelId, eq, hasLowPass }: { mixer: SoundcraftUI, channelId: string, eq: ChannelEq, hasLowPass: boolean }) {
  const lpf = hasLowPass ? eq.lpf : null;
  const bypass = useObservable(eq.bypass$, false);
  const deEsser = useDeEsser(mixer, channelId);
  const bands = [useBand(eq.band(1)), useBand(eq.band(2)), useBand(eq.band(3)), useBand(eq.band(4))];
  const hpfFrequency = useObservable(eq.hpf.frequency$, HPF_RANGE[0]);
  const hpfSlope = useObservable(eq.hpf.slope$, 12);
  const lpfFrequency = useObservable(lpf?.frequency$, LPF_RANGE[1]);
  const lpfSlope = useObservable(lpf?.slope$, 12);
  const isHpfOff = hpfFrequency <= HPF_RANGE[0];
  const isLpfOff = lpfFrequency >= LPF_RANGE[1];

  const getGainDB = (hz: number) =>
    bands.reduce((sum, { frequency, q, gainDB }) => sum + bellGainDB(hz, frequency, q, gainDB), 0)
    + (isHpfOff ? 0 : highPassGainDB(hz, hpfFrequency, hpfSlope))
    + (isLpfOff ? 0 : lowPassGainDB(hz, lpfFrequency, lpfSlope));

  const curveBands = bands.map(({ band, color, frequency, gainDB, q }) => ({
    number: band.band, color, frequency, gainDB, q,
    onChangeQ: (newQ: number) => band.setQ(newQ),
    onChange: (newFrequency: number, newGainDB: number) => {
      band.setFrequency(newFrequency);
      band.setGainDB(newGainDB);
    },
  }));

  return (
    <section className='panel eq-panel' aria-label='Parametric EQ'>
      <header>
        <strong>Parametric EQ</strong>
        <SpectrumButton mixer={mixer} channelId={channelId} />
        <Button lit={!bypass} color='green' onPress={() => eq.setBypass(!bypass)}>EQ ON</Button>
      </header>
      <div className='eq-display'>
        <Spectrum mixer={mixer} channelId={channelId} />
        <EqCurve bands={curveBands} deEsser={deEsser} getGainDB={getGainDB} active={!bypass} />
      </div>
      <div className='eq-columns'>
        <div className='eq-column' style={{ borderTopColor: FILTER_COLOR }}>
          <strong>Filter</strong>
          <FilterControls name='HPF' leds='fill' filter={eq.hpf} frequency={hpfFrequency} slope={hpfSlope} range={HPF_RANGE} isOff={isHpfOff} />
          {lpf && <FilterControls name='LPF' leds='fillFromTop' filter={lpf} frequency={lpfFrequency} slope={lpfSlope} range={LPF_RANGE} isOff={isLpfOff} />}
        </div>
        {bands.map(band => <BandKnobs key={band.band.band} {...band} />)}
        {getChannelFeatures(channelId).deEsser && <DeEsserColumn mixer={mixer} channelId={channelId} />}
      </div>
    </section>
  );
}

export default EqControl;
