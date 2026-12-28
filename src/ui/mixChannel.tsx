import { useCallback } from 'react';
import { MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Knob from '../components/knob';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { useParam } from '../hooks/useParam';
import { AppState, FaderBankKnobMode } from '../interfaces/states';
import { channelColors } from '../statics/channelColors';
import { ALL_MIXES, formatChannelId } from '../utils/channels';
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

function MixChannel({mixer, channelId, channel, appState, isMixMaster}: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  appState: AppState,
  /** shows the output of the mix in place of the master while sends are on the faders */
  isMixMaster?: boolean
}) {
  const { selectedChannel, selectChannel, bankKnobMode, mode, setMode } = appState;

  const [name] = useParam(mixer, `${channelId}.name`, '');
  const [color] = useParam(mixer, `${channelId}.color`, 0);

  const mix = (mode.type === 'sends') ? mode.mix : null;
  const sendPath = getSendPath(channelId, mix);
  const mixClass = (sendPath || isMixMaster) ? `on-mix ${mix?.startsWith('f.') ? 'fx' : 'aux'}` : '';

  const select = () => {
    selectChannel(channelId);
    if (mode.type === 'sends' && ALL_MIXES.includes(channelId)) setMode({ type: 'sends', mix: channelId });
  };

  const meter = !channelId.startsWith('v.') && <VuMeter mixer={mixer} channelId={channelId} />;

  return (
    <div className={`channel-strip ${mixClass}`} data-channel={channelId}>
      {(bankKnobMode === FaderBankKnobMode.pan) ? <PanKnob channel={channel} /> : <GainKnob small mixer={mixer} channelId={channelId} />}
      {(mode.type === 'assign')
        ? <MemberButton mixer={mixer} channelId={channelId} group={mode.group} />
        : <Button lit={selectedChannel === channelId} color='teal' onPress={select}>SEL</Button>}
      <div className='channel-label' style={{ borderBottomColor: channelColors[color] }}><span>{formatChannelId(channelId)}</span>{name || '-'}</div>
      {/* The keys end a drag when the fader gets another function. Otherwise the old level would be sent to the new target. */}
      {sendPath
        ? <SendFader key={sendPath} mixer={mixer} channelId={channelId} sendPath={sendPath}>{meter}</SendFader>
        : <ChannelFader key='channel' mixer={mixer} channelId={channelId} channel={channel}>{meter}</ChannelFader>}
    </div>
  );
}

export default MixChannel;
