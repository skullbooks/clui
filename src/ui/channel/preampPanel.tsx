import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import Dialog from '../../components/dialog';
import Knob from '../../components/knob';
import { useParam, useSwitch } from '../../hooks/useParam';
import { channelColors } from '../../statics/channelColors';
import { getChannelFeatures } from '../../statics/channelFeatures';
import { getChannelById } from '../../utils/channelFinder';
import { formatMs } from '../../utils/dynamics';
import { formatPan } from '../../utils/format';
import { formatSource, SOURCES } from '../../utils/sources';
import ChannelFader from '../channelFader';
import GainKnob from '../gainKnob';
import VuMeter from '../vuMeter';

/** Values above 20 Hz/ms are rare: a square curve makes short delays easier to set */
const toDelay = (position: number, max: number) => Math.round(position ** 2 * max * 10000) / 10000;

function NameField({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [name, setName] = useParam(mixer, `${channelId}.name`, '');
  // null while nobody is typing, so that changes of other clients are visible
  const [draft, setDraft] = useState<string | null>(null);
  // ^ separates the parts of a protocol message
  const save = () => {
    if (draft !== null && draft !== name) setName(draft.replace(/\^/g, '_').trim());
    setDraft(null);
  };

  return <input className='text-field' aria-label='Name' placeholder='Name' maxLength={20} value={draft ?? name}
    onChange={e => setDraft(e.target.value)} onBlur={save} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
}

function ColorButton({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [color, setColor] = useParam(mixer, `${channelId}.color`, 0);
  const [isOpen, setIsOpen] = useState(false);
  const swatch = (value: number) => <span className='swatch' style={{ background: channelColors[value] }}>{value ? '' : 'Off'}</span>;

  return <>
    <Button label='Colour' onPress={() => setIsOpen(true)}>{swatch(color)}</Button>
    {isOpen && <Dialog title='Channel colour' onClose={() => setIsOpen(false)}>
      <div className='button-grid'>
        {channelColors.map((_, value) => <Button key={value} label={`Colour ${value}`} lit={value === color} onPress={() => { setColor(value); setIsOpen(false); }}>{swatch(value)}</Button>)}
      </div>
    </Dialog>}
  </>;
}

function InputControls({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [source, setSource] = useParam(mixer, `${channelId}.src`, '');
  const [isPatching, setIsPatching] = useState(false);
  const isPreamp = source.startsWith('hw.');
  const [phantom, togglePhantom] = useSwitch(mixer, `${source}.phantom`);
  const [hiZ, toggleHiZ] = useSwitch(mixer, `${source}.hiz`);
  const [invert, toggleInvert] = useSwitch(mixer, `${channelId}.invert`);

  return <>
    <div className='button-row'>
      <Button label='Patch' onPress={() => setIsPatching(true)}>{formatSource(source)}</Button>
      {channelId.startsWith('i.') && <ColorButton mixer={mixer} channelId={channelId} />}
    </div>
    <GainKnob mixer={mixer} channelId={channelId} />
    <div className='button-row'>
      <Button label='Phantom power, hold' hold lit={isPreamp && phantom} color='red' disabled={!isPreamp} onPress={togglePhantom}>48V</Button>
      <Button label='Polarity' lit={invert} color='yellow' onPress={toggleInvert}>Ø</Button>
      {['hw.0', 'hw.1'].includes(source) && <Button label='High impedance' lit={hiZ} color='yellow' onPress={toggleHiZ}>Hi-Z</Button>}
    </div>
    {isPatching && <Dialog title='Input patch' onClose={() => setIsPatching(false)}>
      <div className='button-grid'>
        {SOURCES.map(id => <Button key={id} lit={id === source} color='teal' onPress={() => { setSource(id); setIsPatching(false); }}>{formatSource(id)}</Button>)}
      </div>
    </Dialog>}
  </>;
}

function DelayKnob({ mixer, channelId, max }: { mixer: SoundcraftUI, channelId: string, max: number }) {
  const [delay, setDelay] = useParam(mixer, `${channelId}.delay`, 0);
  return <Knob medium label='Delay' caption='Delay' text={delay ? formatMs(delay * 1000) : 'OFF'} value={Math.sqrt(delay / max)} leds={delay ? 'fill' : 'off'}
    resetValue={0} onChange={position => setDelay(toDelay(position, max))} />;
}

function PanControl({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [pan, setPan] = useParam(mixer, `${channelId}.pan`, 0.5);
  return <Knob medium label='Pan' caption='Pan' text={formatPan(pan)} value={pan} leds='center' resetValue={0.5} onChange={setPan} />;
}

function PreampPanel({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const { isInput, maxDelay, pan } = getChannelFeatures(channelId);
  const channel = getChannelById(channelId, mixer);

  return (
    <section className='panel preamp-panel' aria-label='Channel'>
      <div className='preamp-controls'>
        <NameField mixer={mixer} channelId={channelId} />
        {isInput && <InputControls mixer={mixer} channelId={channelId} />}
        <div className='button-row'>
          {maxDelay && <DelayKnob mixer={mixer} channelId={channelId} max={maxDelay} />}
          {pan && <PanControl mixer={mixer} channelId={channelId} />}
        </div>
        {channel && <ChannelFader mixer={mixer} channelId={channelId} channel={channel} />}
      </div>
      {!channelId.startsWith('v.') && <VuMeter mixer={mixer} channelId={channelId} />}
    </section>
  );
}

export default PreampPanel;
