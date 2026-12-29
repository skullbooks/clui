import { useCallback, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Dialog from '../components/dialog';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { useParam } from '../hooks/useParam';
import { GROUP_COUNT } from '../statics/channelFeatures';
import { formatChannelId } from '../utils/channels';
import { canBeMember, getMemberToggle, Group, isMember, SINGLE_GROUP_VALUES } from '../utils/groups';
import { MixerState } from '../utils/muteState';
import NamedButton from './namedButton';
import { CHANNEL_GROUPS, getChannelIds, PickerGroup } from './pickers';

const TYPES = [
  { type: 'dca', title: 'DCA', namePath: 'v', color: 'teal' },
  { type: 'sub', title: 'Sub group', namePath: 's', color: 'yellow' },
  { type: 'mute', title: 'Mute group', namePath: 'mg', color: 'red' },
] as const;

const getType = (type: Group['type']) => TYPES.find(entry => entry.type === type)!;

const INDEXES = Array.from({ length: GROUP_COUNT }, (_, i) => i);

/** Lit if the channel is in the group, pressing it adds or removes the channel */
function MemberButton({ mixer, channelId, group }: { mixer: SoundcraftUI, channelId: string, group: Group }) {
  const { type, index } = group;
  const lit = useMixerState(mixer, useCallback((state: MixerState) => isMember(state, channelId, { type, index }), [channelId, type, index]), false);
  const [name] = useParam(mixer, `${channelId}.name`, '');
  // in mute groups a channel can be in several ones
  const single = type === 'mute' ? null : type;
  const [current] = useParam(mixer, single ? `${channelId}.${SINGLE_GROUP_VALUES[single]}` : '', -1);
  const run = useMixerAction(mixer);
  const text = formatChannelId(channelId);

  return (
    <Button className='named-button' label={text} lit={lit} color={getType(type).color} onPress={() => run(state => getMemberToggle(state, channelId, group))}>
      <span>{text}</span>
      {name && <small>{name}</small>}
      {/* adding it here takes it out of the other one */}
      {single && current >= 0 && !lit && <small className='other-group'>in {single.toUpperCase()} {current + 1}</small>}
    </Button>
  );
}

function MemberList({ mixer, group, onBack, onClose }: { mixer: SoundcraftUI, group: Group, onBack: () => void, onClose: () => void }) {
  const { title, namePath } = getType(group.type);
  const [name] = useParam(mixer, `${namePath}.${group.index}.name`, '');
  return (
    <Dialog title={`${title} ${group.index + 1}${name && `: ${name}`}`} closeText='Done' onBack={onBack} onClose={onClose}>
      <div className='picker'>
        {CHANNEL_GROUPS.map(([groupTitle, types]) => {
          const ids = getChannelIds(types).filter(id => canBeMember(id, group));
          return ids.length > 0 && <PickerGroup key={types} title={groupTitle}>
            {ids.map(id => <MemberButton key={id} mixer={mixer} channelId={id} group={group} />)}
          </PickerGroup>;
        })}
      </div>
    </Dialog>
  );
}

/** Edit the members of DCAs, sub groups and mute groups: first pick the group, then its channels */
function AssignDialog({ mixer, onClose }: { mixer: SoundcraftUI, onClose: () => void }) {
  const [group, setGroup] = useState<Group | null>(null);
  if (group) return <MemberList mixer={mixer} group={group} onBack={() => setGroup(null)} onClose={onClose} />;

  return (
    <Dialog title='Assign channels to' onClose={onClose}>
      {TYPES.map(({ type, title, namePath }) =>
        <div key={type} role='group' aria-label={title}>
          <div className='picker-title'>{title}</div>
          <div className='button-grid big'>
            {INDEXES.map(index => <NamedButton key={index} mixer={mixer} namePath={`${namePath}.${index}.name`} text={`${index + 1}`} label={`${title} ${index + 1}`} lit={false} color='teal'
              onPress={() => setGroup({ type, index })} />)}
          </div>
        </div>)}
    </Dialog>
  );
}

export default AssignDialog;
