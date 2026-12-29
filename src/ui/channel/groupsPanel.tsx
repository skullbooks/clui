import { useCallback } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { useMixerAction, useMixerState } from '../../hooks/useMixerState';
import { ChannelFeatures, GROUP_COUNT } from '../../statics/channelFeatures';
import { getMemberToggle, Group, isMember } from '../../utils/groups';
import { MixerState } from '../../utils/muteState';
import NamedButton from '../namedButton';

const GROUPS = Array.from({ length: GROUP_COUNT }, (_, i) => i);

const TITLES = {
  dca: { row: 'DCA', button: 'DCA', namePath: 'v', color: 'teal' },
  sub: { row: 'Sub group', button: 'Sub group', namePath: 's', color: 'yellow' },
  mute: { row: 'Mute groups', button: 'Mute group', namePath: 'mg', color: 'red' },
} as const;

function MemberButton({ mixer, channelId, group }: { mixer: SoundcraftUI, channelId: string, group: Group }) {
  const { type, index } = group;
  const { button, namePath, color } = TITLES[type];
  const lit = useMixerState(mixer, useCallback((state: MixerState) => isMember(state, channelId, { type, index }), [channelId, type, index]), false);
  const run = useMixerAction(mixer);
  return <NamedButton mixer={mixer} namePath={`${namePath}.${index}.name`} text={`${index + 1}`} label={`${button} ${index + 1}`}
    lit={lit} color={color} onPress={() => run(state => getMemberToggle(state, channelId, group))} />;
}

function GroupRow({ mixer, channelId, type }: { mixer: SoundcraftUI, channelId: string, type: Group['type'] }) {
  const title = TITLES[type].row;
  return (
    <div className='group-row' role='group' aria-label={title}>
      <div className='button-group-title'>{title}</div>
      <div>{GROUPS.map(index => <MemberButton key={index} mixer={mixer} channelId={channelId} group={{ type, index }} />)}</div>
    </div>
  );
}

function GroupsPanel({ mixer, channelId, features }: { mixer: SoundcraftUI, channelId: string, features: ChannelFeatures }) {
  return (
    <section className='panel groups-panel' aria-label='Groups'>
      {features.dca && <GroupRow mixer={mixer} channelId={channelId} type='dca' />}
      {features.subGroup && <GroupRow mixer={mixer} channelId={channelId} type='sub' />}
      {features.muteGroups && <GroupRow mixer={mixer} channelId={channelId} type='mute' />}
    </section>
  );
}

export default GroupsPanel;
