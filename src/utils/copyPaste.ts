import { ChannelFeatures, getChannelFeatures } from '../statics/channelFeatures';
import { getLinkedPaths } from './linkedPaths';
import { Changes, getLinkedChannelIds, MixerState } from './muteState';
import { isCopied } from './stereoLink';
import { readText, writeText } from './storage';

export type Part = 'eq' | 'gate' | 'compressor' | 'deEsser' | 'aux' | 'fx';

/** Settings of a channel, paths without the channel ID */
export interface Clipboard {
  channelId: string;
  /** the pan of the AUX sends is not copied from or to a stereo pair, because it is fixed there */
  isLinked: boolean;
  values: Record<string, number | string>;
}

/** The values before the last paste */
export interface PasteUndo {
  channelId: string;
  /** in ms since 1970 */
  time: number;
  changes: Changes;
}

export const PARTS: { part: Part, text: string, prefix: string, feature: keyof ChannelFeatures }[] = [
  { part: 'eq', text: 'EQ', prefix: 'eq.', feature: 'eq' },
  { part: 'gate', text: 'Gate', prefix: 'gate.', feature: 'gate' },
  { part: 'compressor', text: 'Compressor', prefix: 'dyn.', feature: 'compressor' },
  { part: 'deEsser', text: 'De-esser', prefix: 'deesser.', feature: 'deEsser' },
  { part: 'aux', text: 'AUX sends', prefix: 'aux.', feature: 'auxSends' },
  { part: 'fx', text: 'FX sends', prefix: 'fx.', feature: 'fxSends' },
];

/** The master has other paths than all other channels, and there is no second one to paste to. DCAs have nothing to copy. */
export const canCopy = (channelId: string) => channelId !== '' && channelId !== 'm' && PARTS.some(({ feature }) => getChannelFeatures(channelId)[feature]);

/** What both channels have. A graphic EQ does not fit to a parametric one. */
export function getCommonParts(from: string, to: string): Part[] {
  if (!canCopy(from) || !canCopy(to)) return [];
  const [source, target] = [getChannelFeatures(from), getChannelFeatures(to)];
  return PARTS.filter(({ feature }) => source[feature] && source[feature] === target[feature]).map(({ part }) => part);
}

const isLinked = (state: MixerState, channelId: string) => getLinkedChannelIds(state, channelId).length > 1;

export function copyChannel(state: MixerState, channelId: string): Clipboard {
  const values = Object.entries(state).flatMap(([path, value]): [string, number | string][] => {
    if (!path.startsWith(`${channelId}.`) || value === undefined) return [];
    const name = path.slice(channelId.length + 1);
    return PARTS.some(({ prefix }) => name.startsWith(prefix)) && isCopied(name) ? [[name, value]] : [];
  });
  return { channelId, isLinked: isLinked(state, channelId), values: Object.fromEntries(values) };
}

/** Only what is different, also for the other side of a stereo pair */
export function getPasteChanges(state: MixerState, clipboard: Clipboard, channelId: string, parts: Part[]): Changes {
  const possible = getCommonParts(clipboard.channelId, channelId);
  const prefixes = PARTS.filter(({ part }) => parts.includes(part) && possible.includes(part)).map(({ prefix }) => prefix);
  const keepsPan = clipboard.isLinked || isLinked(state, channelId);
  const changes = new Map<string, number | string>();
  for (const [name, value] of Object.entries(clipboard.values)) {
    if (!prefixes.some(prefix => name.startsWith(prefix)) || (keepsPan && name.endsWith('.pan'))) continue;
    getLinkedPaths(state, `${channelId}.${name}`).filter(path => state[path] !== undefined).forEach(path => changes.set(path, value));
  }
  return [...changes].filter(([path, value]) => state[path] !== value);
}

/** The current values of everything that will be changed */
export const getOldValues = (state: MixerState, changes: Changes): Changes =>
  changes.flatMap(([path]): Changes => state[path] === undefined ? [] : [[path, state[path]]]);

/** Object in `localStorage`, the same in all windows. Returns the same object until it changes, as `useSyncExternalStore` needs it. */
function createStore<T>(key: string, isValid: (value: Partial<T>) => boolean) {
  let cache: { text: string | null, value: T | null } = { text: null, value: null };
  const parse = (text: string | null): T | null => {
    try {
      const value = JSON.parse(text ?? 'null');
      return value && isValid(value) ? value : null;
    } catch {
      return null;
    }
  };
  return {
    get: () => {
      const text = readText(key);
      if (text !== cache.text) cache = { text, value: parse(text) };
      return cache.value;
    },
    set: (value: T | null) => writeText(key, value && JSON.stringify(value)),
  };
}

export const clipboardStore = createStore<Clipboard>('clui.clipboard', ({ channelId, values }) => typeof channelId === 'string' && typeof values === 'object');
export const undoStore = createStore<PasteUndo>('clui.pasteUndo', ({ channelId, changes }) => typeof channelId === 'string' && Array.isArray(changes));
