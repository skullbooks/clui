import { useSyncExternalStore } from 'react';
import { getLayout } from '../utils/layoutStore';
import { subscribeStorage } from '../utils/storage';

/** Banks and user keys of this browser. Change them with `saveLayout()`. */
export const useLayout = () => useSyncExternalStore(subscribeStorage, getLayout);
