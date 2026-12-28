import { useCallback } from 'react';
import { MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Knob from '../components/knob';
import { useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { useParam } from '../hooks/useParam';
import { AppState, FaderBankKnobMode } from '../interfaces/states';
import { channelColors } from '../statics/channelColors';
import { formatChannelId } from '../utils/channels';
import { formatPan } from '../utils/format';
import { MixerState } from '../utils/muteState';
import { getSendPath, isInGroupMix } from '../utils/sends';
import ChannelFader, { SendFader } from './channelFader';
import GainKnob from './gainKnob';
import VuMeter from './vuMeter';

function PanKnob({ channel }: { channel: MasterChannel | MasterBus }) {
  const pan = useObservable(channel.pan$, 0.5);
  return <Knob small label='Pan' text={formatPan(pan)} value={pan} leds='center' resetValue={0.5} onChange={value => channel.setPan(value)} />;
}

function MixChannel({mixer, channelId, channel, appState, isMixMaster}: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  appState: AppState,
  /** shows the output of the mix in place of the master while sends are on the faders */
  isMixMaster?: boolean
}) {
  const { bankKnobMode, sendsMix, selectedChannel, selectChannel } = appState;

  const [name] = useParam(mixer, `${channelId}.name`, '');
  const [color] = useParam(mixer, `${channelId}.color`, 0);

  const sendPath = getSendPath(channelId, sendsMix);
  // 'none' if this makes no difference for the channel
  const membership = useMixerState(mixer, useCallback((state: MixerState) => {
    const isMember = isInGroupMix(state, channelId, sendsMix);
    return isMember === null ? 'none' : isMember ? 'member' : 'other';
  }, [channelId, sendsMix]), 'none');
  const isOnMix = sendPath || isMixMaster || membership === 'member';
  const mixClass = isOnMix ? `on-mix mix-${sendsMix?.[0]}` : membership === 'other' ? 'not-in-mix' : '';

  const meter = !channelId.startsWith('v.') && <VuMeter mixer={mixer} channelId={channelId} />;

  return (
    <div className={`channel-strip ${mixClass}`} data-channel={channelId}>
      {(bankKnobMode === FaderBankKnobMode.pan) ? <PanKnob channel={channel} /> : <GainKnob small mixer={mixer} channelId={channelId} />}
      <Button lit={selectedChannel === channelId} color='teal' onPress={() => selectChannel(channelId)}>SEL</Button>
      <div className='channel-label' style={{ borderBottomColor: channelColors[color] }}><span>{formatChannelId(channelId)}</span>{name || '-'}</div>
      {/* The keys end a drag when the fader gets another function. Otherwise the old level would be sent to the new target. */}
      {sendPath
        ? <SendFader key={sendPath} mixer={mixer} channelId={channelId} sendPath={sendPath}>{meter}</SendFader>
        : <ChannelFader key='channel' mixer={mixer} channelId={channelId} channel={channel}>{meter}</ChannelFader>}
    </div>
  );
}

export default MixChannel;
