import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import Knob from '../../components/knob';
import { useParam, useSwitch } from '../../hooks/useParam';
import * as dynamics from '../../utils/dynamics';
import { LedMode } from '../../utils/knobLeds';
import DynamicsCurve from './dynamicsCurve';
import { GateLed, ReductionMeter } from './dynamicsMeters';

const COLOR = 'var(--led-yellow)';

interface ParamKnobProps {
  mixer: SoundcraftUI;
  path: string;
  label: string;
  caption: string;
  format: (value: number) => string;
  leds?: LedMode;
  /** turning right lowers the value of the mixer */
  reversed?: boolean;
  resetValue?: number;
  color?: string;
}

function ParamKnob({ mixer, path, format, reversed, color = COLOR, ...knob }: ParamKnobProps) {
  const [value, setValue] = useParam(mixer, path, 0);
  const flip = (position: number) => reversed ? 1 - position : position;
  return <Knob medium {...knob} color={color} text={format(value)} value={flip(value)} onChange={position => setValue(flip(position))} />;
}

export function GatePanel({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const path = `${channelId}.gate`;
  const [bypass, toggleBypass] = useSwitch(mixer, `${path}.bypass`);
  const [thresh] = useParam(mixer, `${path}.thresh`, 0);
  const [depth] = useParam(mixer, `${path}.depth`, 0);
  const curve = { threshold: dynamics.toThresholdDB(thresh), depth: dynamics.toGateDepthDB(depth) };

  return (
    <section className='panel dynamics-panel' aria-label='Gate'>
      <header>
        <strong>Gate</strong>
        <GateLed mixer={mixer} channelId={channelId} />
        <Button label='Gate ON' lit={!bypass} color='green' onPress={toggleBypass}>IN</Button>
      </header>
      <DynamicsCurve active={!bypass} color='var(--led-yellow)' getOutput={input => dynamics.getGateOutput(input, curve)} />
      <div className='knob-grid'>
        <ParamKnob mixer={mixer} path={`${path}.thresh`} label='Gate Threshold' caption='Threshold' format={value => dynamics.formatDB(dynamics.toThresholdDB(value))} />
        <ParamKnob mixer={mixer} path={`${path}.depth`} label='Gate Depth' caption='Depth' reversed format={value => `${dynamics.toGateDepthDB(value).toFixed(0)} dB`} />
        <ParamKnob mixer={mixer} path={`${path}.attack`} label='Gate Attack' caption='Attack' leds='point' format={value => dynamics.formatMs(dynamics.toGateAttackMs(value))} />
        <ParamKnob mixer={mixer} path={`${path}.hold`} label='Gate Hold' caption='Hold' leds='point' format={value => dynamics.formatMs(dynamics.toGateHoldMs(value))} />
        <ParamKnob mixer={mixer} path={`${path}.release`} label='Gate Release' caption='Release' leds='point' format={value => dynamics.formatMs(dynamics.toGateReleaseMs(value))} />
      </div>
    </section>
  );
}

/** @param section `dyn.l` for the master, which has values for both sides */
export function CompressorPanel({ mixer, channelId, section }: { mixer: SoundcraftUI, channelId: string, section: 'dyn' | 'dyn.l' }) {
  const path = `${channelId}.${section}`;
  const [bypass, toggleBypass] = useSwitch(mixer, `${channelId}.dyn.bypass`);
  const [softKnee, toggleSoftKnee] = useSwitch(mixer, `${path}.softknee`);
  const [threshold] = useParam(mixer, `${path}.threshold`, 1);
  const [ratio] = useParam(mixer, `${path}.ratio`, 1);
  const [makeup] = useParam(mixer, `${path}.outgain`, 1 / 3);
  const curve = { threshold: dynamics.toThresholdDB(threshold), ratio: dynamics.toRatio(ratio), makeup: dynamics.toMakeupDB(makeup), softKnee };

  return (
    <section className='panel dynamics-panel' aria-label='Compressor'>
      <header>
        <strong>Compressor</strong>
        <Button lit={softKnee} color='yellow' onPress={toggleSoftKnee}>Soft</Button>
        <Button label='Compressor ON' lit={!bypass} color='green' onPress={toggleBypass}>IN</Button>
      </header>
      <DynamicsCurve active={!bypass} color='var(--led-yellow)' getOutput={input => dynamics.getCompressorOutput(input, curve)} />
      <ReductionMeter mixer={mixer} channelId={channelId} />
      <div className='knob-grid'>
        <ParamKnob mixer={mixer} path={`${path}.threshold`} label='Compressor Threshold' caption='Threshold' format={value => dynamics.formatDB(dynamics.toThresholdDB(value))} />
        <ParamKnob mixer={mixer} path={`${path}.ratio`} label='Compressor Ratio' caption='Ratio' reversed format={value => dynamics.formatRatio(dynamics.toRatio(value))} />
        <ParamKnob mixer={mixer} path={`${path}.outgain`} label='Compressor Gain' caption='Gain' color='var(--led-red)' resetValue={1 / 3} format={value => dynamics.formatDB(dynamics.toMakeupDB(value))} />
        <ParamKnob mixer={mixer} path={`${path}.attack`} label='Compressor Attack' caption='Attack' leds='point' format={value => dynamics.formatMs(dynamics.toCompAttackMs(value))} />
        <ParamKnob mixer={mixer} path={`${path}.release`} label='Compressor Release' caption='Release' leds='point' format={value => dynamics.formatMs(dynamics.toCompReleaseMs(value))} />
      </div>
    </section>
  );
}
