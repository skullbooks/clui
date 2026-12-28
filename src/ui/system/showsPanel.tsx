import { ReactNode, useMemo, useState } from 'react';
import { filter, map, merge, switchMap, timer } from 'rxjs';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import List from '../../components/list';
import { useObservable } from '../../hooks/useObservable';
import { useParam } from '../../hooks/useParam';
import { useShows } from '../../hooks/useShows';
import { cleanName, getShowCommands, isReserved } from '../../utils/showCommands';
import { ConfirmDialog, NameDialog } from '../dialogs';

/** Errors of the mixer, e.g. `MSG^$ERR_SAVESNAPSHOT`. They disappear after some seconds. */
function useMixerError(mixer: SoundcraftUI) {
  const error$ = useMemo(() => mixer.conn.inbound$.pipe(
    filter(message => message.startsWith('MSG^$ERR_')),
    map(message => message.split('^')[1].slice(5)),
    switchMap(error => merge(timer(0).pipe(map(() => `The mixer reports an error: ${error}`)), timer(6000).pipe(map(() => '')))),
  ), [mixer]);
  return useObservable(error$, '');
}

function ShowsPanel({ mixer }: { mixer: SoundcraftUI }) {
  const shows = useShows(mixer);
  const currentShow = useObservable(mixer.shows.currentShow$, '');
  const currentSnapshot = useObservable(mixer.shows.currentSnapshot$, '');
  const [unsavedGroups] = useParam(mixer, 'var.unsaved.mutegroups', 0);
  const [unsavedSafes] = useParam(mixer, 'var.unsaved.chsafes', 0);
  const error = useMixerError(mixer);
  const commands = useMemo(() => getShowCommands(mixer), [mixer]);

  // what is not selected by the user is the loaded one
  const [picked, setPicked] = useState<{ show: string, snapshot: string | null } | null>(null);
  const show = picked && picked.show in shows ? picked.show : currentShow;
  const isShowLoaded = show === currentShow;
  const snapshots = shows[show]?.snapshots ?? [];
  const wanted = (picked?.show === show ? picked.snapshot : null) ?? (isShowLoaded ? currentSnapshot : null);
  const snapshot = wanted !== null && snapshots.includes(wanted) ? wanted : null;
  const isLocked = snapshot === null || isReserved(snapshot);

  const [dialog, setDialog] = useState<((close: () => void) => ReactNode) | null>(null);
  const close = () => setDialog(null);
  const confirm = (title: string, text: string, action: string, onConfirm: () => void) =>
    setDialog(() => () => <ConfirmDialog title={title} text={text} action={action} onConfirm={onConfirm} onClose={close} />);
  const askName = (title: string, initial: string, names: string[], onSave: (name: string) => void) =>
    setDialog(() => () => <NameDialog title={title} initial={initial} onClose={close} onSave={name => onSave(cleanName(name))}
      check={name => isReserved(name) ? 'Names with * are reserved for the mixer' : names.includes(cleanName(name)) ? 'This name exists already' : null} />);

  return (
    <section className='panel shows-panel' aria-label='Shows'>
      <div className='shows-status'>
        <div>Loaded: <strong>{currentShow || '-'} / {currentSnapshot || '-'}</strong></div>
        <Button lit={unsavedGroups === 1 || unsavedSafes === 1} color='yellow' onPress={() => commands.saveShow(currentShow)}>Save mute groups</Button>
        <small>Members of mute groups are not part of a snapshot. This saves them in the loaded show.</small>
        {error && <div className='problem' role='alert'>{error}</div>}
      </div>
      <div className='shows-lists'>
        <List title='Shows' items={Object.keys(shows)} selected={show} current={currentShow} onSelect={name => setPicked({ show: name, snapshot: null })} />
        <div className='list-actions' role='group' aria-label='Show actions'>
          <Button disabled={isShowLoaded} onPress={() => confirm('Load show', `Load the show "${show}"? This can change the whole mix.`, 'Load', () => mixer.shows.loadShow(show))}>Load</Button>
          <Button onPress={() => askName('New show', '', Object.keys(shows), name => { commands.createShow(name); setPicked({ show: name, snapshot: null }); })}>New</Button>
          <Button disabled={!show} onPress={() => askName('Rename show', show, Object.keys(shows), name => { commands.renameShow(show, name, isShowLoaded); setPicked({ show: name, snapshot: null }); })}>Rename</Button>
          <Button disabled={isShowLoaded} color='red' onPress={() => confirm('Delete show', `Delete the show "${show}" with ${snapshots.length} snapshots? This cannot be undone.`, 'Delete', () => commands.deleteShow(show))}>Delete</Button>
        </div>
        <List title={`Snapshots of ${show}`} items={snapshots} selected={snapshot} current={isShowLoaded ? currentSnapshot : undefined} onSelect={name => setPicked({ show, snapshot: name })} />
        <div className='list-actions' role='group' aria-label='Snapshot actions'>
          <Button disabled={snapshot === null} onPress={() => snapshot !== null && confirm('Load snapshot', `Load "${snapshot}"${isShowLoaded ? '' : ` and its show "${show}"`}? Changes since the last save are lost.`, 'Load', () => commands.loadSnapshot(show, snapshot, isShowLoaded))}>Load</Button>
          <Button disabled={isLocked || !isShowLoaded} onPress={() => snapshot !== null && confirm('Save snapshot', `Replace "${snapshot}" with the current mix?`, 'Replace', () => mixer.shows.saveSnapshot(show, snapshot))}>Save</Button>
          <Button disabled={!isShowLoaded} onPress={() => askName('Save as', '', snapshots, name => { mixer.shows.saveSnapshot(show, name); setPicked({ show, snapshot: name }); })}>Save as</Button>
          <Button disabled={isLocked} onPress={() => snapshot !== null && askName('Rename snapshot', snapshot, snapshots, name => { commands.renameSnapshot(show, snapshot, name, isShowLoaded && snapshot === currentSnapshot); setPicked({ show, snapshot: name }); })}>Rename</Button>
          <Button disabled={isLocked} onPress={() => snapshot !== null && confirm('Delete snapshot', `Delete "${snapshot}"? This cannot be undone.`, 'Delete', () => commands.deleteSnapshot(show, snapshot))}>Delete</Button>
        </div>
      </div>
      {dialog?.(close)}
    </section>
  );
}

export default ShowsPanel;
