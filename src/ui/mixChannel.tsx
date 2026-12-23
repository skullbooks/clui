import { HwChannel, isMasterChannel, MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Fader from '../components/fader';
import Knob from '../components/knob';
import { useMute } from '../hooks/useMute';
import { useObservable } from '../hooks/useObservable';
import { AppState, FaderBankKnobMode } from '../interfaces/states';
import GainKnob from './gainKnob';

function PanKnob({ channel }: { channel: MasterChannel | MasterBus }) {
  const pan = useObservable(channel.pan$, 0.5);
  const percent = Math.round((pan - 0.5) * 100);
  const text = (percent === 0) ? 'C' : `${percent < 0 ? 'L' : 'R'} ${Math.abs(percent)}`;
  return <Knob small label='Pan' text={text} value={pan} leds='center' resetValue={0.5} onChange={value => channel.setPan(value)} />;
}

function MixChannel({mixer, channelId, channel, hwChannel, appState}: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  hwChannel: HwChannel | null,
  appState: AppState
}) {
  const { selectedChannel, selectChannel, bankKnobMode } = appState;

  const channelNumber = (channelId === 'm') ? 'M' : Number(channelId.split('.')[1])+1;
  // the master bus has no mute
  const mutableChannel = isMasterChannel(channel) ? channel : null;

  const channelName = useObservable(channel.name$, `${channelNumber}`);
  const [muteState, toggleMute] = useMute(mixer, channelId, mutableChannel);
  const faderLevel = useObservable(channel.faderLevel$, 0);
  const faderLevelDB = useObservable(channel.faderLevelDB$, -Infinity);
  const levelText = `${(faderLevelDB === -Infinity) ? '-∞' : faderLevelDB} dB`;

  return (
    <div className='channel-strip' data-channel={channelId}>
      {(bankKnobMode === FaderBankKnobMode.pan) ? <PanKnob channel={channel} /> : <GainKnob small hwChannel={hwChannel} />}
      <Button lit={selectedChannel === channelId} color='yellow' onPress={() => selectChannel(channelId)}>SEL</Button>
      <div className='channel-label'><span>CH {channelNumber}</span>{channelName}</div>
      <Button lit={muteState !== 'on'} blink={muteState === 'indirect'} color='red' disabled={!mutableChannel} onPress={toggleMute}>ON</Button>
      <div className='channel-level'>{levelText}</div>
      <Fader label='Fader' text={levelText} value={faderLevel} onChange={value => channel.setFaderLevel(value)} />
    </div>
  );
}

export default MixChannel;
