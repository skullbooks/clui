import { useSyncExternalStore } from 'react';
import { KnownMixer, MIXERS_KEY, parseMixers } from '../utils/settings';
import { readText, subscribeStorage } from '../utils/storage';

/** Mixers that this browser was connected to, the last one first */
export const useKnownMixers = (): KnownMixer[] => parseMixers(useSyncExternalStore(subscribeStorage, () => readText(MIXERS_KEY)));
