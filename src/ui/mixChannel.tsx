import { useCallback } from 'react';
import { MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Knob from '../components/knob';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { useParam } from '../hooks/useParam';
import { AppState, FaderBankKnobMode } from '../interfaces/states';
import { channelColors } from '../statics/channelColors';
import { formatChannelId } from '../utils/channels';
import { formatPan } from '../utils/format';
import { canBeMember, getMemberToggle, Group, isMember } from '../utils/groups';
import { MixerState } from '../utils/muteState';
import { getSendPath } from '../utils/sends';
import ChannelFader, { SendFader } from './channelFader';
import GainKnob from './gainKnob';
import VuMeter from './vuMeter';

function PanKnob({ channel }: { channel: MasterChannel | MasterBus }) {
  const pan = useObservable(channel.pan$, 0.5);
  return <Knob small label='Pan' text={formatPan(pan)} value={pan} leds='center' resetValue={0.5} onChange={value => channel.setPan(value)} />;
}

/** SEL in the assign mode: lit if the channel is in the group, pressing it adds or removes the channel */
function MemberButton({ mixer, channelId, group }: { mixer: SoundcraftUI, channelId: string, group: Group }) {
  const { type, index } = group;
  const lit = useMixerState(mixer, useCallback((state: MixerState) => isMember(state, channelId, { type, index }), [channelId, type, index]), false);
  const run = useMixerAction(mixer);
  return <Button lit={lit} color={type === 'dca' ? 'teal' : 'red'} disabled={!canBeMember(channelId, group)}
    onPress={() => run(state => getMemberToggle(state, channelId, group))}>SEL</Button>;
}

function SelectButton({ mixer, channelId, appState: { mode, setMode, selectedChannel, selectChannel } }: { mixer: SoundcraftUI, channelId: string, appState: AppState }) {
  if (mode.type !== 'assign') return <Button lit={selectedChannel === channelId} color='teal' onPress={() => selectChannel(channelId)}>SEL</Button>;

  const { group } = mode;
  // A DCA can be a member of a mute group. Otherwise its SEL picks the DCA whose members are edited.
  if (channelId.startsWith('v.') && group?.type !== 'mute') {
    const index = Number(channelId.slice(2));
    const isTarget = group?.index === index;
    return <Button lit={isTarget} color='yellow' onPress={() => setMode({ type: 'assign', group: isTarget ? null : { type: 'dca', index } }, channelId)}>SEL</Button>;
  }
  if (!group) return <Button disabled onPress={() => undefined}>SEL</Button>;
  return <MemberButton mixer={mixer} channelId={channelId} group={group} />;
}

function MixChannel({mixer, channelId, channel, appState, isMixMaster}: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  appState: AppState,
  /** shows the output of the mix in place of the master while sends are on the faders */
  isMixMaster?: boolean
}) {
  const { bankKnobMode, sendsMix } = appState;

  const [name] = useParam(mixer, `${channelId}.name`, '');
  const [color] = useParam(mixer, `${channelId}.color`, 0);

  const sendPath = getSendPath(channelId, sendsMix);
  const mixClass = (sendPath || isMixMaster) ? `on-mix ${sendsMix?.startsWith('f.') ? 'fx' : 'aux'}` : '';

  const meter = !channelId.startsWith('v.') && <VuMeter mixer={mixer} channelId={channelId} />;

  return (
    <div className={`channel-strip ${mixClass}`} data-channel={channelId}>
      {(bankKnobMode === FaderBankKnobMode.pan) ? <PanKnob channel={channel} /> : <GainKnob small mixer={mixer} channelId={channelId} />}
      <SelectButton mixer={mixer} channelId={channelId} appState={appState} />
      <div className='channel-label' style={{ borderBottomColor: channelColors[color] }}><span>{formatChannelId(channelId)}</span>{name || '-'}</div>
      {/* The keys end a drag when the fader gets another function. Otherwise the old level would be sent to the new target. */}
      {sendPath
        ? <SendFader key={sendPath} mixer={mixer} channelId={channelId} sendPath={sendPath}>{meter}</SendFader>
        : <ChannelFader key='channel' mixer={mixer} channelId={channelId} channel={channel}>{meter}</ChannelFader>}
    </div>
  );
}

export default MixChannel;
