import { useEffect, useState } from 'react';
import { Observable } from 'rxjs';

/**
 * Subscribe a component to a mixer value.
 *
 * Returns `initial` until the first emission, or forever if there is no source.
 * The last value is kept when `source$` changes, so give components a `key` with
 * the channel ID if they can switch to another channel.
 */
export function useObservable<T>(source$: Observable<T> | null | undefined, initial: T): T {
  const [value, setValue] = useState(initial);

  useEffect(() => {
    const subscription = source$?.subscribe(next => setValue(() => next));
    return () => subscription?.unsubscribe();
  }, [source$]);

  return value;
}
