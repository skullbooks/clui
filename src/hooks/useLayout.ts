import { useSyncExternalStore } from 'react';
import { getLayout, subscribeLayout } from '../utils/layoutStore';

/** Banks and user keys of this browser. Change them with `saveLayout()`. */
export const useLayout = () => useSyncExternalStore(subscribeLayout, getLayout);
