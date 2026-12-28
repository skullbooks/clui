import { filter, map, Observable, shareReplay } from 'rxjs';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { Meter, parseMeters } from './meters';

const cache = new WeakMap<SoundcraftUI, Observable<Record<string, Meter>>>();

/** The mixer sends meters only when they change, so new subscribers get the last ones */
export function getMeters$(mixer: SoundcraftUI) {
  let meters$ = cache.get(mixer);
  if (!meters$) {
    meters$ = mixer.conn.inbound$.pipe(
      filter(message => message.startsWith('VU2^')),
      map(message => parseMeters(message.slice(4))),
      shareReplay(1)
    );
    cache.set(mixer, meters$);
  }
  return meters$;
}
