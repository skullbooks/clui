import { ReactNode, useCallback } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { useMixerAction, useMixerState } from '../../hooks/useMixerState';
import { useParam } from '../../hooks/useParam';
import { ChannelFeatures, GROUP_COUNT } from '../../statics/channelFeatures';
import { getMemberToggle, Group, isMember } from '../../utils/groups';
import { MixerState } from '../../utils/muteState';
import NamedButton from '../namedButton';

const GROUPS = Array.from({ length: GROUP_COUNT }, (_, i) => i);

/** A channel is in one sub group at most. Pressing it again takes the channel out. */
function SubGroups({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [group, setGroup] = useParam(mixer, `${channelId}.subgroup`, -1);
  return (
    <GroupRow title='Sub group'>
      {GROUPS.map(i => <NamedButton key={i} mixer={mixer} namePath={`s.${i}.name`} text={`${i + 1}`} label={`Sub group ${i + 1}`} lit={group === i} color='yellow'
        onPress={() => setGroup(group === i ? -1 : i)} />)}
    </GroupRow>
  );
}

function MemberButton({ mixer, channelId, group }: { mixer: SoundcraftUI, channelId: string, group: Group }) {
  const { type, index } = group;
  const lit = useMixerState(mixer, useCallback((state: MixerState) => isMember(state, channelId, { type, index }), [channelId, type, index]), false);
  const run = useMixerAction(mixer);
  const isDca = type === 'dca';
  return <NamedButton mixer={mixer} namePath={`${isDca ? 'v' : 'mg'}.${index}.name`} text={`${index + 1}`} label={`${isDca ? 'DCA' : 'Mute group'} ${index + 1}`}
    lit={lit} color={isDca ? 'teal' : 'red'} onPress={() => run(state => getMemberToggle(state, channelId, group))} />;
}

function GroupRow({ title, children }: { title: string, children: ReactNode }) {
  return (
    <div className='group-row' role='group' aria-label={title}>
      <div className='button-group-title'>{title}</div>
      <div>{children}</div>
    </div>
  );
}

function GroupsPanel({ mixer, channelId, features }: { mixer: SoundcraftUI, channelId: string, features: ChannelFeatures }) {
  return (
    <section className='panel groups-panel' aria-label='Groups'>
      {features.dca && <GroupRow title='DCA'>{GROUPS.map(index => <MemberButton key={index} mixer={mixer} channelId={channelId} group={{ type: 'dca', index }} />)}</GroupRow>}
      {features.subGroup && <SubGroups mixer={mixer} channelId={channelId} />}
      {features.muteGroups && <GroupRow title='Mute groups'>{GROUPS.map(index => <MemberButton key={index} mixer={mixer} channelId={channelId} group={{ type: 'mute', index }} />)}</GroupRow>}
    </section>
  );
}

export default GroupsPanel;
