import { useCallback } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { UserKeyAction } from '../interfaces/states';
import { getMuteGroupToggle, isMuteGroupActive, MixerState } from '../utils/muteState';

/** Key that switches a mute group. It has the name of the group, and is red while the group is muted. */
function UserKey({ mixer, action: { muteGroup } }: { mixer: SoundcraftUI, action: UserKeyAction }) {
  const isActive = useMixerState(mixer, useCallback((state: MixerState) => isMuteGroupActive(state, muteGroup), [muteGroup]), false);
  const name = useMixerState(mixer, useCallback((state: MixerState) => `${state[`mg.${muteGroup}.name`] ?? ''}`, [muteGroup]), '');
  const run = useMixerAction(mixer);
  const defaultName = typeof muteGroup === 'number' ? `Mute ${muteGroup + 1}` : `Mute ${muteGroup.toUpperCase()}`;

  return (
    <Button lit={isActive} color='red' className='user-key' label={`Mute group ${name || defaultName}`} onPress={() => run(state => getMuteGroupToggle(state, muteGroup))}>
      {name || defaultName}
    </Button>
  );
}

export default UserKey;
