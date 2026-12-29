import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import Dialog from '../../components/dialog';
import Knob from '../../components/knob';
import { useParam, useSwitch } from '../../hooks/useParam';
import { channelColors } from '../../statics/channelColors';
import { getChannelFeatures } from '../../statics/channelFeatures';
import { getChannelById } from '../../utils/channelFinder';
import { formatChannelId, getNeighbour } from '../../utils/channels';
import { formatMs } from '../../utils/dynamics';
import { formatPan } from '../../utils/format';
import { formatSource, SOURCES } from '../../utils/sources';
import ChannelFader from '../channelFader';
import GainKnob from '../gainKnob';
import NameField from '../nameField';
import VuMeter from '../vuMeter';
import LinkButton from './linkButton';

/** Values above 20 Hz/ms are rare: a square curve makes short delays easier to set */
const toDelay = (position: number, max: number) => Math.round(position ** 2 * max * 10000) / 10000;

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

function InputPatch({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [source, setSource] = useParam(mixer, `${channelId}.src`, '');
  const [isPatching, setIsPatching] = useState(false);

  return <>
    <Button label='Patch' onPress={() => setIsPatching(true)}>{formatSource(source)}</Button>
    {channelId.startsWith('i.') && <ColorButton mixer={mixer} channelId={channelId} />}
    {isPatching && <Dialog title='Input patch' onClose={() => setIsPatching(false)}>
      <div className='button-grid'>
        {SOURCES.map(id => <Button key={id} lit={id === source} color='teal' onPress={() => { setSource(id); setIsPatching(false); }}>{formatSource(id)}</Button>)}
      </div>
    </Dialog>}
  </>;
}

function PreampControls({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [source] = useParam(mixer, `${channelId}.src`, '');
  const isPreamp = source.startsWith('hw.');
  const [phantom, togglePhantom] = useSwitch(mixer, `${source}.phantom`);
  const [invert, toggleInvert] = useSwitch(mixer, `${channelId}.invert`);

  return <>
    <Button label='Phantom power, hold' hold lit={isPreamp && phantom} color='red' disabled={!isPreamp} onPress={togglePhantom}>48V</Button>
    <Button label='Polarity' lit={invert} color='yellow' onPress={toggleInvert}>Ø</Button>
  </>;
}

/** Only the first two sockets can be switched to high impedance */
function HiZButton({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [source] = useParam(mixer, `${channelId}.src`, '');
  const [hiZ, toggleHiZ] = useSwitch(mixer, `${source}.hiz`);
  if (!['hw.0', 'hw.1'].includes(source)) return null;
  return <Button label='High impedance' lit={hiZ} color='yellow' onPress={toggleHiZ}>Hi-Z</Button>;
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

/** Steps through all channels, in the order of the channel picker */
function ChannelSteps({ channelId, onSelect }: { channelId: string, onSelect: (channelId: string) => void }) {
  const [previous, next] = [getNeighbour(channelId, -1), getNeighbour(channelId, 1)];
  return (
    <div className='channel-steps'>
      <Button label='Previous channel' disabled={!previous} onPress={() => previous && onSelect(previous)}>&lt;</Button>
      <strong>{formatChannelId(channelId)}</strong>
      <Button label='Next channel' disabled={!next} onPress={() => next && onSelect(next)}>&gt;</Button>
    </div>
  );
}

function PreampPanel({ mixer, channelId, onSelect }: { mixer: SoundcraftUI, channelId: string, onSelect: (channelId: string) => void }) {
  const { isInput, maxDelay, pan, stereoLink } = getChannelFeatures(channelId);
  const channel = getChannelById(channelId, mixer);

  return (
    <section className='panel preamp-panel' aria-label='Channel'>
      <NameField mixer={mixer} id={channelId} />
      {(isInput || stereoLink) && <div className='button-row'>
        {isInput && <InputPatch mixer={mixer} channelId={channelId} />}
        {/* the key closes the dialog when another channel is selected */}
        {stereoLink && <LinkButton key={channelId} mixer={mixer} channelId={channelId} />}
      </div>}
      <div className='preamp-main'>
        <div className='preamp-controls'>
          {isInput && <GainKnob mixer={mixer} channelId={channelId} />}
          <div className='preamp-columns'>
            <div className='preamp-column'>
              {isInput && <PreampControls mixer={mixer} channelId={channelId} />}
              {pan && <PanControl mixer={mixer} channelId={channelId} />}
              {maxDelay && <DelayKnob mixer={mixer} channelId={channelId} max={maxDelay} />}
              {isInput && <HiZButton mixer={mixer} channelId={channelId} />}
            </div>
            <div className='preamp-column'>
              {channel && <ChannelFader mixer={mixer} channelId={channelId} channel={channel} />}
            </div>
          </div>
        </div>
        {!channelId.startsWith('v.') && <VuMeter mixer={mixer} channelId={channelId} />}
      </div>
      <ChannelSteps channelId={channelId} onSelect={onSelect} />
    </section>
  );
}

export default PreampPanel;
