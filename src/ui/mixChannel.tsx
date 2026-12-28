import { useCallback } from 'react';
import { MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Knob from '../components/knob';
import { useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { AppState, FaderBankKnobMode } from '../interfaces/states';
import { channelColors } from '../statics/channelColors';
import { formatPan } from '../utils/format';
import { MixerState } from '../utils/muteState';
import ChannelFader from './channelFader';
import GainKnob from './gainKnob';
import VuMeter from './vuMeter';

function PanKnob({ channel }: { channel: MasterChannel | MasterBus }) {
  const pan = useObservable(channel.pan$, 0.5);
  return <Knob small label='Pan' text={formatPan(pan)} value={pan} leds='center' resetValue={0.5} onChange={value => channel.setPan(value)} />;
}

function MixChannel({mixer, channelId, channel, appState}: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  appState: AppState
}) {
  const { selectedChannel, selectChannel, bankKnobMode } = appState;

  const channelNumber = (channelId === 'm') ? 'M' : Number(channelId.split('.')[1])+1;

  const channelName = useObservable(channel.name$, `${channelNumber}`);
  const color = useMixerState(mixer, useCallback((state: MixerState) => Number(state[`${channelId}.color`] ?? 0), [channelId]), 0);

  return (
    <div className='channel-strip' data-channel={channelId}>
      {(bankKnobMode === FaderBankKnobMode.pan) ? <PanKnob channel={channel} /> : <GainKnob small mixer={mixer} channelId={channelId} />}
      <Button lit={selectedChannel === channelId} color='teal' onPress={() => selectChannel(channelId)}>SEL</Button>
      <div className='channel-label' style={{ borderBottomColor: channelColors[color] }}><span>CH {channelNumber}</span>{channelName}</div>
      <ChannelFader mixer={mixer} channelId={channelId} channel={channel}>
        {!channelId.startsWith('v.') && <VuMeter mixer={mixer} channelId={channelId} />}
      </ChannelFader>
    </div>
  );
}

export default MixChannel;
