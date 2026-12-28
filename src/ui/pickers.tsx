import { ReactNode, useEffect, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Dialog from '../components/dialog';
import { useObservable } from '../hooks/useObservable';
import { UserKeyAction } from '../interfaces/states';
import { ALL_CHANNELS, ALL_MIXES, formatChannelId } from '../utils/channels';
import NamedButton from './namedButton';

function PickerGroup({ title, children }: { title: string, children: ReactNode }) {
  return (
    <div role='group' aria-label={title}>
      <div className='picker-title'>{title}</div>
      <div className='button-grid wide'>{children}</div>
    </div>
  );
}

const CHANNEL_GROUPS: [title: string, types: string][] = [['Inputs', 'i'], ['Line, player and FX', 'lpf'], ['Sub groups and DCAs', 'sv'], ['AUX', 'a'], ['Master', 'm']];

/** Choose the channel for a fader, `null` for an empty slot */
export function ChannelPicker({ mixer, title, value, onPick, onClose }: {
  mixer: SoundcraftUI, title: string, value: string | null, onPick: (channelId: string | null) => void, onClose: () => void
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className='picker'>
        {CHANNEL_GROUPS.map(([groupTitle, types]) =>
          <PickerGroup key={types} title={groupTitle}>
            {ALL_CHANNELS.filter(id => types.includes(id[0])).map(id =>
              <NamedButton key={id} mixer={mixer} namePath={`${id}.name`} text={formatChannelId(id)} lit={id === value} color='teal' onPress={() => onPick(id)} />)}
            {types === 'm' && <Button lit={value === null} color='teal' onPress={() => onPick(null)}>Empty</Button>}
          </PickerGroup>)}
      </div>
    </Dialog>
  );
}

const MUTE_GROUPS = [0, 1, 2, 3, 4, 5, 'fx', 'all'] as const;

/** Choose what a user key does */
export function UserKeyPicker({ mixer, title, value, onPick, onClose }: {
  mixer: SoundcraftUI, title: string, value: UserKeyAction, onPick: (action: UserKeyAction) => void, onClose: () => void
}) {
  const show = useObservable(mixer.shows.currentShow$, '');
  const snapshots = useObservable(mixer.shows.shows$, {})[show]?.snapshots ?? [];
  // somebody else may have saved a snapshot since the start
  useEffect(() => mixer.shows.refreshShows(), [mixer]);

  return (
    <Dialog title={title} onClose={onClose}>
      <div className='picker'>
        <PickerGroup title='Mute groups'>
          {MUTE_GROUPS.map(group => <NamedButton key={group} mixer={mixer} namePath={`mg.${group}.name`} lit={value.type === 'mute' && value.group === group} color='teal'
            text={typeof group === 'number' ? `Mute ${group + 1}` : `Mute ${group.toUpperCase()}`} onPress={() => onPick({ type: 'mute', group })} />)}
        </PickerGroup>
        <PickerGroup title='Tap tempo'>
          {[null, 0, 1, 2, 3].map(fx => <Button key={fx} lit={value.type === 'tap' && value.fx === fx} color='teal' label={fx === null ? 'Tap all delays' : `Tap FX ${fx + 1}`}
            onPress={() => onPick({ type: 'tap', fx })}>{fx === null ? 'All delays' : `FX ${fx + 1}`}</Button>)}
        </PickerGroup>
        <PickerGroup title='Sends on fader'>
          {ALL_MIXES.map(mix => <NamedButton key={mix} mixer={mixer} namePath={`${mix}.name`} text={formatChannelId(mix)} color='teal'
            lit={value.type === 'sends' && value.mix === mix} onPress={() => onPick({ type: 'sends', mix })} />)}
        </PickerGroup>
        <PickerGroup title={`Load a snapshot of the show ${show}`}>
          {snapshots.map(name => <Button key={name} className='user-key' lit={value.type === 'snapshot' && value.show === show && value.name === name} color='teal'
            onPress={() => onPick({ type: 'snapshot', show, name })}>{name}</Button>)}
        </PickerGroup>
        <PickerGroup title='No function'>
          <Button lit={value.type === 'none'} color='teal' onPress={() => onPick({ type: 'none' })}>Empty</Button>
        </PickerGroup>
      </div>
    </Dialog>
  );
}

export function BankNameDialog({ name, onSave, onClose }: { name: string, onSave: (name: string) => void, onClose: () => void }) {
  const [draft, setDraft] = useState(name);
  const save = () => onSave(draft.trim() || name);
  return (
    <Dialog title='Bank name' onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); save(); }}>
        <input className='text-field' aria-label='Bank name' maxLength={12} autoFocus value={draft} onChange={e => setDraft(e.target.value)} />
        <Button onPress={save}>Save</Button>
      </form>
    </Dialog>
  );
}
