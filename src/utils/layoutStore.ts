import { Bank, Layout, UserKeyAction } from '../interfaces/states';
import { defaultLayout } from '../statics/config';
import { ALL_CHANNELS, ALL_MIXES } from './channels';

const KEY = 'clui.layout';

function isUserKeyAction(value: unknown): value is UserKeyAction {
  const action = value as UserKeyAction | null;
  switch (action?.type) {
    case 'none':
      return true;
    case 'mute':
      return [0, 1, 2, 3, 4, 5, 'fx', 'all'].includes(action.group);
    case 'tap':
      return [null, 0, 1, 2, 3].includes(action.fx);
    case 'sends':
      return ALL_MIXES.includes(action.mix);
    case 'snapshot':
      return typeof action.show === 'string' && typeof action.name === 'string';
    default:
      return false;
  }
}

/** Read a layout from text. Everything that is missing or wrong is taken from the default, so the app always starts. */
export function parseLayout(text: string | null): Layout {
  let data: Partial<Layout> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // use the default
  }
  const banks = Object.entries(defaultLayout.banks).map(([block, defaults]) => [block, defaults.map((fallback, i): Bank => {
    const bank = data?.banks?.[block]?.[i];
    if (typeof bank?.name !== 'string' || !Array.isArray(bank.channels)) return fallback;
    return { name: bank.name, channels: fallback.channels.map((_, slot) => ALL_CHANNELS.includes(bank.channels[slot] ?? '') ? bank.channels[slot] : null) };
  })]);
  const userKeys = defaultLayout.userKeys.map((fallback, i) => isUserKeyAction(data?.userKeys?.[i]) ? data.userKeys[i] : fallback);
  return { banks: Object.fromEntries(banks), userKeys };
}

const listeners = new Set<() => void>();
let cache: { text: string | null, layout: Layout } | null = null;

/** Returns the same object until the layout changes, as `useSyncExternalStore` needs it */
export function getLayout(): Layout {
  const text = localStorage.getItem(KEY);
  if (!cache || cache.text !== text) cache = { text, layout: parseLayout(text) };
  return cache.layout;
}

export function saveLayout(layout: Layout | null) {
  if (layout) localStorage.setItem(KEY, JSON.stringify(layout));
  else localStorage.removeItem(KEY);
  listeners.forEach(listener => listener());
}

export function subscribeLayout(listener: () => void) {
  listeners.add(listener);
  // sent by the browser when another window changes the layout
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export const withBank = (layout: Layout, block: string, index: number, change: Partial<Bank>): Layout =>
  ({ ...layout, banks: { ...layout.banks, [block]: layout.banks[block].map((bank, i) => i === index ? { ...bank, ...change } : bank) } });

export const withUserKey = (layout: Layout, index: number, action: UserKeyAction): Layout =>
  ({ ...layout, userKeys: layout.userKeys.map((key, i) => i === index ? action : key) });
