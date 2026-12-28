import { useCallback } from 'react';
import { take } from 'rxjs';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { getLinkedPaths } from '../utils/linkedPaths';
import { MixerState } from '../utils/muteState';
import { useMixerState } from './useMixerState';

/**
 * Read and write any value of the mixer by its path, e.g. `i.0.gate.thresh`. For everything the library has no
 * function for. Writing also changes linked channels.
 */
export function useParam(mixer: SoundcraftUI, path: string, initial: number): [number, (value: number) => void];
export function useParam(mixer: SoundcraftUI, path: string, initial: string): [string, (value: string) => void];
export function useParam(mixer: SoundcraftUI, path: string, initial: string | number): [string | number, (value: never) => void] {
  const value = useMixerState<string | number>(mixer, useCallback((state: MixerState) => state[path] ?? initial, [path, initial]), initial);

  const setValue = useCallback((next: string | number) => {
    mixer.store.state$.pipe(take(1)).subscribe(state => getLinkedPaths(state as MixerState, path).forEach(linked => {
      if (typeof next === 'number') mixer.conn.setd(linked, next);
      else mixer.conn.sets(linked, next);
    }));
  }, [mixer, path]);

  return [value, setValue];
}

/** Same for values that are 0 or 1 */
export function useSwitch(mixer: SoundcraftUI, path: string): [boolean, () => void] {
  const [value, setValue] = useParam(mixer, path, 0);
  return [value === 1, () => setValue(value === 1 ? 0 : 1)];
}
