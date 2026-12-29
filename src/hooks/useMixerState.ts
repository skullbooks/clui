import { useCallback, useMemo } from 'react';
import { distinctUntilChanged, map, take } from 'rxjs';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { Changes, MixerState } from '../utils/muteState';
import { useObservable } from './useObservable';

/** A value that depends on several mixer values. `select` must return a primitive and be stable (`useCallback`). */
export function useMixerState<T extends string | number | boolean>(mixer: SoundcraftUI, select: (state: MixerState) => T, initial: T): T {
  const value$ = useMemo(() => mixer.store.state$.pipe(map(state => select(state as MixerState)), distinctUntilChanged()), [mixer, select]);
  return useObservable(value$, initial);
}

/** Send changes that are calculated from the current state */
export function useMixerAction(mixer: SoundcraftUI) {
  return useCallback((getChanges: (state: MixerState) => Changes) => {
    mixer.store.state$.pipe(take(1)).subscribe(state =>
      getChanges(state as MixerState).forEach(([path, value]) => {
        if (typeof value === 'number') mixer.conn.setd(path, value);
        else mixer.conn.sets(path, value);
      }));
  }, [mixer]);
}
