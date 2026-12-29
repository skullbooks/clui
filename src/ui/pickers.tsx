import { ReactNode } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Dialog from '../components/dialog';
import { useObservable } from '../hooks/useObservable';
import { useShows } from '../hooks/useShows';
import { Bank, UserKeyAction } from '../interfaces/states';
import { ALL_CHANNELS, ALL_MIXES, formatChannelId } from '../utils/channels';
import NamedButton from './namedButton';

export function PickerGroup({ title, children }: { title: string, children: ReactNode }) {
  return (
    <div role='group' aria-label={title}>
      <div className='picker-title'>{title}</div>
      <div className='button-grid wide'>{children}</div>
    </div>
  );
}

export const CHANNEL_GROUPS: [title: string, types: string][] = [['Inputs', 'i'], ['Line, player and FX', 'lpf'], ['Sub groups and DCAs', 'sv'], ['AUX', 'a'], ['Master', 'm']];

/** @param types one letter per channel type, e.g. `lpf` */
export const getChannelIds = (types: string) => ALL_CHANNELS.filter(id => types.includes(id[0]));

/** Choose the channel for a fader, `null` for an empty slot */
export function ChannelPicker({ mixer, title, value, onPick, onClose }: {
  mixer: SoundcraftUI, title: string, value: string | null, onPick: (channelId: string | null) => void, onClose: () => void
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className='picker'>
        {CHANNEL_GROUPS.map(([groupTitle, types]) =>
          <PickerGroup key={types} title={groupTitle}>
            {getChannelIds(types).map(id =>
              <NamedButton key={id} mixer={mixer} namePath={`${id}.name`} text={formatChannelId(id)} lit={id === value} color='teal' onPress={() => onPick(id)} />)}
            {types === 'm' && <Button lit={value === null} color='teal' onPress={() => onPick(null)}>Empty</Button>}
          </PickerGroup>)}
      </div>
    </Dialog>
  );
}

/** Choose the bank on the right that is switched together with one on the left */
export function RightBankPicker({ title, banks, value, onPick, onClose }: {
  title: string, banks: Bank[], value: number | undefined, onPick: (bank: number | undefined) => void, onClose: () => void
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className='button-grid big'>
        {banks.map(({ name }, i) => <Button key={i} lit={i === value} color='teal' onPress={() => onPick(i)}>{name}</Button>)}
        <Button lit={value === undefined} color='teal' onPress={() => onPick(undefined)}>None</Button>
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
  const snapshots = useShows(mixer)[show]?.snapshots ?? [];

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
        <PickerGroup title='Settings of the selected channel'>
          <Button lit={value.type === 'copy'} color='teal' onPress={() => onPick({ type: 'copy' })}>Copy</Button>
          <Button lit={value.type === 'paste'} color='teal' onPress={() => onPick({ type: 'paste' })}>Paste</Button>
        </PickerGroup>
        <PickerGroup title='FX settings in the channel view'>
          {[0, 1, 2, 3].map(fx => <Button key={fx} lit={value.type === 'fx' && value.fx === fx} color='teal' label={`Settings of FX ${fx + 1}`}
            onPress={() => onPick({ type: 'fx', fx })}>FX {fx + 1}</Button>)}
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
