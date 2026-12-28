import { useCallback } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { useParam } from '../hooks/useParam';
import { getMuteGroupToggle, isMuteGroupActive, MixerState, MuteGroupId } from '../utils/muteState';

/** Has the name of the group, and is red while the group is muted */
function MuteGroupKey({ mixer, group, isTarget, onAssign }: {
  mixer: SoundcraftUI,
  group: MuteGroupId,
  /** marked, because its members are edited */
  isTarget?: boolean,
  /** called instead of muting the group */
  onAssign?: () => void
}) {
  const isActive = useMixerState(mixer, useCallback((state: MixerState) => isMuteGroupActive(state, group), [group]), false);
  const [name] = useParam(mixer, `mg.${group}.name`, '');
  const run = useMixerAction(mixer);
  const text = name || (typeof group === 'number' ? `Mute ${group + 1}` : `Mute ${group.toUpperCase()}`);

  return (
    <Button lit={isActive} color='red' className={`user-key ${onAssign ? 'assignable' : ''} ${isTarget ? 'target' : ''}`}
      label={`${onAssign ? 'Edit members of' : 'Mute group'} ${text}`} onPress={onAssign ?? (() => run(state => getMuteGroupToggle(state, group)))}>
      {text}
    </Button>
  );
}

export default MuteGroupKey;
