import { useCallback, useRef, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import { useLayout } from '../hooks/useLayout';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { useParam } from '../hooks/useParam';
import { AppState, UserKeyAction } from '../interfaces/states';
import { formatChannelId } from '../utils/channels';
import { EFFECT_NAMES } from '../utils/effects';
import { KeySet, saveLayout, withUserKey } from '../utils/layoutStore';
import { getMuteGroupToggle, isMuteGroupActive, MixerState, MuteGroupId } from '../utils/muteState';
import { getTempoPaths, TapTempo } from '../utils/tapTempo';
import { CopyKey, PasteKey } from './copyPasteKeys';
import { UserKeyPicker } from './pickers';

/** Has the name of the group, and is red while the group is muted */
function MuteGroupKey({ mixer, group }: { mixer: SoundcraftUI, group: MuteGroupId }) {
  const isActive = useMixerState(mixer, useCallback((state: MixerState) => isMuteGroupActive(state, group), [group]), false);
  const [name] = useParam(mixer, `mg.${group}.name`, '');
  const run = useMixerAction(mixer);
  const text = name || (typeof group === 'number' ? `Mute ${group + 1}` : `Mute ${group.toUpperCase()}`);

  return (
    <Button lit={isActive} color='red' className='user-key' label={`Mute group ${text}`} onPress={() => run(state => getMuteGroupToggle(state, group))}>
      {text}
    </Button>
  );
}

/** Tap tempo for all delays, or only for one FX */
export function TapKey({ mixer, fx, text = fx === null ? 'TAP' : `TAP FX ${fx + 1}` }: { mixer: SoundcraftUI, fx: number | null, text?: string }) {
  const tempo = useRef(new TapTempo());
  const run = useMixerAction(mixer);
  // 0 if there is no delay
  const bpm = useMixerState(mixer, useCallback((state: MixerState) => Number(state[getTempoPaths(state, fx)[0]] ?? 0), [fx]), 0);

  const tap = () => {
    const next = tempo.current.tap(performance.now());
    if (next !== null) run(state => getTempoPaths(state, fx).map(path => [path, next]));
  };

  return (
    <Button className='user-key' label={`Tap tempo ${fx === null ? 'all delays' : `FX ${fx + 1}`}`} disabled={bpm === 0} immediate onPress={tap}>
      {text}
      <small>{bpm > 0 && <i className='tempo-led' key={bpm} style={{ animationDuration: `${60 / bpm}s` }} />}{bpm ? Math.round(bpm) : 'no delay'}</small>
    </Button>
  );
}

/** Selects the FX, so that all channel windows show its settings. Pressed again, it goes back to the last channel that is not an FX. */
function FxKey({ mixer, fx, appState: { selectedChannel, lastChannel, selectChannel } }: { mixer: SoundcraftUI, fx: number, appState: AppState }) {
  const [name] = useParam(mixer, `f.${fx}.name`, '');
  const [type] = useParam(mixer, `f.${fx}.fxtype`, -1);
  const isSelected = selectedChannel === `f.${fx}`;
  return (
    <Button className='user-key' label={`Open FX ${fx + 1}`} lit={isSelected} onPress={() => selectChannel(isSelected && lastChannel ? lastChannel : `f.${fx}`)}>
      FX {fx + 1}
      <small>{name || EFFECT_NAMES[type] || 'Off'}</small>
    </Button>
  );
}

function SendsKey({ mixer, mix, appState: { sendsMix, setMode } }: { mixer: SoundcraftUI, mix: string, appState: AppState }) {
  const [name] = useParam(mixer, `${mix}.name`, '');
  const isActive = sendsMix === mix;
  return (
    <Button className='user-key' label={`Sends on fader ${formatChannelId(mix)}`} lit={isActive} color='yellow' onPress={() => isActive ? setMode({ type: 'normal' }) : setMode({ type: 'sends' }, mix)}>
      {name || formatChannelId(mix)}
      <small>Sends</small>
    </Button>
  );
}

/** Must be held, because it changes the whole mix. Only works while its show is loaded. */
function SnapshotKey({ mixer, show, name }: { mixer: SoundcraftUI, show: string, name: string }) {
  const currentShow = useObservable(mixer.shows.currentShow$, '');
  const currentSnapshot = useObservable(mixer.shows.currentSnapshot$, '');
  const isShowLoaded = show === currentShow;
  return (
    <Button className='user-key' label={`Load snapshot ${name}, hold`} hold color='green' lit={isShowLoaded && name === currentSnapshot} disabled={!isShowLoaded}
      onPress={() => mixer.shows.loadSnapshot(show, name)}>
      {name}
      <small>Snapshot</small>
    </Button>
  );
}

/** Key with a function that the user has chosen. With `isSetup` it opens the list of functions. */
function UserKey({ mixer, number, action, appState, isSetup, onChange }: {
  mixer: SoundcraftUI, number: number, action: UserKeyAction, appState: AppState, isSetup: boolean, onChange: (action: UserKeyAction) => void
}) {
  const [isPicking, setIsPicking] = useState(false);
  const key = (() => {
    switch (action.type) {
      case 'mute':
        return <MuteGroupKey key={action.group} mixer={mixer} group={action.group} />;
      case 'tap':
        return <TapKey key={action.fx} mixer={mixer} fx={action.fx} />;
      case 'fx':
        return <FxKey key={action.fx} mixer={mixer} fx={action.fx} appState={appState} />;
      case 'sends':
        return <SendsKey key={action.mix} mixer={mixer} mix={action.mix} appState={appState} />;
      case 'snapshot':
        return <SnapshotKey mixer={mixer} show={action.show} name={action.name} />;
      case 'copy':
        return <CopyKey mixer={mixer} channelId={appState.selectedChannel} />;
      case 'paste':
        // the key closes the dialog when another channel is selected, so that nothing is pasted to the wrong one
        return <PasteKey key={appState.selectedChannel} mixer={mixer} channelId={appState.selectedChannel} />;
      case 'none':
        return <Button className='user-key' label={`Empty key ${number}`} disabled onPress={() => undefined}>-</Button>;
    }
  })();
  if (!isSetup) return key;

  return (
    <div className='setup-key'>
      {/* shows the key as it is, but does not press it */}
      <div inert>{key}</div>
      <Button label={`Set up key ${number}`} onPress={() => setIsPicking(true)}>{''}</Button>
      {isPicking && <UserKeyPicker mixer={mixer} title={`User key ${number}`} value={action} onClose={() => setIsPicking(false)}
        onPick={next => { onChange(next); setIsPicking(false); }} />}
    </div>
  );
}

/** All keys of the fader view or of the channel view */
export function UserKeys({ mixer, set, appState, isSetup }: { mixer: SoundcraftUI, set: KeySet, appState: AppState, isSetup: boolean }) {
  const layout = useLayout();
  return layout[set].map((action, i) => <UserKey key={i} mixer={mixer} number={i + 1} action={action} appState={appState} isSetup={isSetup}
    onChange={next => saveLayout(withUserKey(layout, set, i, next))} />);
}
