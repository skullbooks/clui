import { useEffect } from 'react';
import { filter, startWith } from 'rxjs';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { useObservable } from './useObservable';

/** All shows with their snapshots. The library only requests them at the start, not when the mixer reports a change. */
export function useShows(mixer: SoundcraftUI) {
  useEffect(() => {
    const subscription = mixer.conn.inbound$.pipe(filter(message => message === 'UPDATE_SHOWS'), startWith('')).subscribe(() => mixer.shows.refreshShows());
    return () => subscription.unsubscribe();
  }, [mixer]);
  return useObservable(mixer.shows.shows$, {});
}
