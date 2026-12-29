import { Bank, Layout, UserKeyAction } from '../interfaces/states';
import { defaultLayout, FIRST_USER_BANK, LEFT_BLOCK, RIGHT_BLOCK } from '../statics/config';
import { ALL_CHANNELS, ALL_MIXES } from './channels';
import { readText, writeText } from './storage';

const KEY = 'clui.layout';

/** The fader view and the channel view have their own keys */
export type KeySet = 'userKeys' | 'channelKeys';

function isUserKeyAction(value: unknown): value is UserKeyAction {
  const action = value as UserKeyAction | null;
  switch (action?.type) {
    case 'none':
    case 'copy':
    case 'paste':
      return true;
    case 'mute':
      return [0, 1, 2, 3, 4, 5, 'fx', 'all'].includes(action.group);
    case 'tap':
      return [null, 0, 1, 2, 3].includes(action.fx);
    case 'fx':
      return [0, 1, 2, 3].includes(action.fx);
    case 'sends':
      return ALL_MIXES.includes(action.mix);
    case 'snapshot':
      return typeof action.show === 'string' && typeof action.name === 'string';
    default:
      return false;
  }
}

/** Only the user banks on the left can switch the bank on the right */
export const canHaveRightBank = (block: string, index: number) => block === LEFT_BLOCK && index >= FIRST_USER_BANK;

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
    const rightBank = canHaveRightBank(block, i) && typeof bank.rightBank === 'number' && defaultLayout.banks[RIGHT_BLOCK][bank.rightBank] ? { rightBank: bank.rightBank } : {};
    return { ...rightBank, name: bank.name, channels: fallback.channels.map((_, slot) => ALL_CHANNELS.includes(bank.channels[slot] ?? '') ? bank.channels[slot] : null) };
  })]);
  const readKeys = (set: KeySet) => defaultLayout[set].map((fallback, i) => {
    const action = data?.[set]?.[i];
    return isUserKeyAction(action) ? action : fallback;
  });
  return { banks: Object.fromEntries(banks), userKeys: readKeys('userKeys'), channelKeys: readKeys('channelKeys') };
}

let cache: { text: string | null, layout: Layout } | null = null;

/** Returns the same object until the layout changes, as `useSyncExternalStore` needs it */
export function getLayout(): Layout {
  const text = readText(KEY);
  if (!cache || cache.text !== text) cache = { text, layout: parseLayout(text) };
  return cache.layout;
}

/** `null` resets it to the default */
export const saveLayout = (layout: Layout | null) => writeText(KEY, layout && JSON.stringify(layout));

export const withBank = (layout: Layout, block: string, index: number, change: Partial<Bank>): Layout =>
  ({ ...layout, banks: { ...layout.banks, [block]: layout.banks[block].map((bank, i) => i === index ? { ...bank, ...change } : bank) } });

export const withUserKey = (layout: Layout, set: KeySet, index: number, action: UserKeyAction): Layout =>
  ({ ...layout, [set]: layout[set].map((key, i) => i === index ? action : key) });
