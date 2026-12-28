import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import { AppState } from '../interfaces/states';
import { GROUP_COUNT } from '../statics/channelFeatures';
import MuteGroupKey from './muteGroupKey';

const GROUPS = Array.from({ length: GROUP_COUNT }, (_, i) => i);

/**
 * Fixed keys for the mute groups, in every view. While "Assign" is active, a key selects the group instead of muting
 * it, and the SEL buttons add or remove channels. SEL on a DCA selects this DCA.
 */
function GroupsColumn({ mixer, appState }: { mixer: SoundcraftUI, appState: AppState }) {
  const { mode, setMode, selectedChannel } = appState;
  const isAssigning = mode.type === 'assign';
  const group = isAssigning ? mode.group : null;

  const toggleAssign = () => {
    if (isAssigning) setMode({ type: 'normal' });
    else setMode({ type: 'assign', group: selectedChannel.startsWith('v.') ? { type: 'dca', index: Number(selectedChannel.slice(2)) } : null });
  };

  return (
    <aside className='sidebar'>
      <div className='sidebar-space' />
      <Button label='Assign groups' className='user-key' lit={isAssigning} blink={isAssigning && !group} color='yellow' onPress={toggleAssign}>
        Assign
        {isAssigning && <small>{group ? `${group.type === 'dca' ? 'DCA' : 'Mute'} ${group.index + 1}` : 'pick group'}</small>}
      </Button>
      <div className='button-group' role='group' aria-label='Mute groups'>
        <div className='button-group-title'>Mute</div>
        {GROUPS.map(index => {
          const isTarget = group?.type === 'mute' && group.index === index;
          return <MuteGroupKey key={index} mixer={mixer} group={index} isTarget={isTarget}
            onAssign={isAssigning ? () => setMode({ type: 'assign', group: isTarget ? null : { type: 'mute', index } }) : undefined} />;
        })}
        <MuteGroupKey mixer={mixer} group='fx' />
        <MuteGroupKey mixer={mixer} group='all' />
      </div>
    </aside>
  );
}

export default GroupsColumn;
