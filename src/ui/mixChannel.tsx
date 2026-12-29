import { useCallback } from 'react';
import { MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Knob from '../components/knob';
import { useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { useParam } from '../hooks/useParam';
import { AppState, FaderBankKnobMode } from '../interfaces/states';
import { channelColors } from '../statics/channelColors';
import { formatChannelId, getNeighbour } from '../utils/channels';
import { formatPan } from '../utils/format';
import { MixerState } from '../utils/muteState';
import { getSendPath, isInGroupMix } from '../utils/sends';
import ChannelFader, { SendFader } from './channelFader';
import GainKnob from './gainKnob';
import LinkMark from './linkMark';
import VuMeter from './vuMeter';

function PanKnob({ channel }: { channel: MasterChannel | MasterBus }) {
  const pan = useObservable(channel.pan$, 0.5);
  return <Knob small label='Pan' text={formatPan(pan)} value={pan} leds='center' resetValue={0.5} onChange={value => channel.setPan(value)} />;
}

/** Pan of the send to a stereo AUX */
function SendPanKnob({ mixer, sendPath }: { mixer: SoundcraftUI, sendPath: string }) {
  const [pan, setPan] = useParam(mixer, `${sendPath}.pan`, 0.5);
  return <Knob small label='Send pan' text={formatPan(pan)} value={pan} leds='center' resetValue={0.5} color='var(--led-blue)' onChange={setPan} />;
}

function MixChannel({mixer, channelId, channel, appState, isMixMaster, neighbours = []}: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  appState: AppState,
  /** shows the output of the mix in place of the master while sends are on the faders */
  isMixMaster?: boolean,
  /** channels on the faders at the left and right side */
  neighbours?: (string | null | undefined)[]
}) {
  const { bankKnobMode, sendsMix, selectedChannel, selectChannel } = appState;

  const [name] = useParam(mixer, `${channelId}.name`, '');
  const [color] = useParam(mixer, `${channelId}.color`, 0);

  // 0 left, 1 right, -1 not linked
  const [side] = useParam(mixer, `${channelId}.stereoIndex`, -1);
  const partner = side === -1 ? undefined : getNeighbour(channelId, side === 0 ? 1 : -1);
  // the labels of a pair are joined if the strips are side by side
  const joinClass = partner && neighbours[side === 0 ? 1 : 0] === partner ? (side === 0 ? 'joined-right' : 'joined-left') : '';

  const sendPath = getSendPath(channelId, sendsMix);
  const [mixSide] = useParam(mixer, `${sendsMix}.stereoIndex`, -1);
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
      {bankKnobMode === FaderBankKnobMode.gain
        ? <GainKnob small mixer={mixer} channelId={channelId} />
        : sendPath && mixSide !== -1 ? <SendPanKnob key={`${sendPath}.pan`} mixer={mixer} sendPath={sendPath} /> : <PanKnob key='channel.pan' channel={channel} />}
      <Button lit={selectedChannel === channelId} color='yellow' onPress={() => selectChannel(channelId)}>SEL</Button>
      <div className={`channel-label ${joinClass}`} style={{ borderBottomColor: channelColors[color] }}><span>{formatChannelId(channelId)}{partner && <LinkMark />}</span>{name || '-'}</div>
      {/* The keys end a drag when the fader gets another function. Otherwise the old level would be sent to the new target. */}
      {sendPath
        ? <SendFader key={sendPath} mixer={mixer} channelId={channelId} sendPath={sendPath}>{meter}</SendFader>
        : <ChannelFader key='channel' mixer={mixer} channelId={channelId} channel={channel}>{meter}</ChannelFader>}
    </div>
  );
}

export default MixChannel;
