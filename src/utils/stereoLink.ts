import { AUX_COUNT, getChannelFeatures } from '../statics/channelFeatures';
import { ALL_CHANNELS, getNeighbour } from './channels';
import { Changes, getLinkedChannelIds, MixerState } from './muteState';

/*
 * Same rules as in the Soundcraft app. The mixer only stores `stereoIndex` (0 left, 1 right, -1 not linked), everything
 * else is the job of the app. After linking, `linkedPaths.ts` keeps both sides equal.
 */

/** Belong to the socket, the player, the name and so on, and are never copied to another channel */
const NOT_COPIED = ['gain', 'phantom', 'invert', 'hiz', 'digitech', 'src', 'scsrc', 'safe', 'color', 'name', 'stereoIndex', 'mtkrec',
  'instrument', 'iosyscmd', 'iosysname', 'disablegain', 'amix', 'amixgroup'];

export const isCopied = (value: string) => !NOT_COPIED.includes(value.split('.')[0]) && value !== 'dyn.gain';

/** Any two neighbours of the same type can be linked. `null` if there is no channel on the right. */
export function getRightNeighbour(channelId: string): string | null {
  const next = getNeighbour(channelId, 1);
  return getChannelFeatures(channelId).stereoLink && next?.split('.')[0] === channelId.split('.')[0] ? next : null;
}

const isLinked = (state: MixerState, channelId: string) => getLinkedChannelIds(state, channelId).length > 1;

const setSendPans = (channelId: string, pan: number): Changes =>
  getChannelFeatures(channelId).auxSends ? Array.from({ length: AUX_COUNT }, (_, bus): Changes[number] => [`${channelId}.aux.${bus}.pan`, pan]) : [];

/** Link a channel with the next one, which gets all settings of the left one. Empty if this is not possible. */
export function getLinkChanges(state: MixerState, left: string): Changes {
  const right = getRightNeighbour(left);
  if (!right || isLinked(state, left) || isLinked(state, right)) return [];

  const changes: Changes = [];
  const copy = (from: string, to: string) => {
    const value = state[from];
    if (value !== undefined && state[to] !== undefined && state[to] !== value) changes.push([to, value]);
  };

  Object.keys(state).filter(path => path.startsWith(`${left}.`)).map(path => path.slice(left.length + 1)).filter(isCopied)
    // these are set to the left and to the right below, only the pan of an AUX itself is a normal setting
    .filter(value => !value.endsWith('.pan') && (value !== 'pan' || left.startsWith('a.')))
    .forEach(value => copy(`${left}.${value}`, `${right}.${value}`));
  // tells all clients that the mute groups have to be saved
  if (state[`${left}.mgmask`] !== state[`${right}.mgmask`]) changes.push(['var.unsaved.mutegroups', 1]);

  if (left.startsWith('a.')) {
    const [from, to] = [left, right].map(id => id.split('.')[1]);
    // The Soundcraft app leaves out the pan of the sends. It always writes both later, so they should not start different.
    ALL_CHANNELS.filter(id => getChannelFeatures(id).auxSends).forEach(id =>
      ['value', 'post', 'mute', 'pan'].forEach(value => copy(`${id}.aux.${from}.${value}`, `${id}.aux.${to}.${value}`)));
    // sends to an AUX that is used as a matrix
    ALL_CHANNELS.filter(id => /^[asm]/.test(id)).forEach(id =>
      ['value', 'mute', 'r.value', 'r.mute'].forEach(value => copy(`${id}.mtx.${from}.${value}`, `${id}.mtx.${to}.${value}`)));
    return [...changes, ...setMatrixPans(left, 0), ...setMatrixPans(right, 1), ...setStereoIndex(left, 0, right, 1)];
  }

  return [
    ...changes,
    ...setStereoIndex(left, 0, right, 1),
    [`${left}.pan`, 0], [`${right}.pan`, 1],
    ...setSendPans(left, 0), ...setSendPans(right, 1),
  ];
}

const setMatrixPans = (channelId: string, pan: number) => Array.from({ length: AUX_COUNT }, (_, bus): Changes[number] => [`${channelId}.mtx.${bus}.pan`, pan]);

const setStereoIndex = (left: string, leftIndex: number, right: string, rightIndex: number): Changes =>
  [[`${left}.stereoIndex`, leftIndex], [`${right}.stereoIndex`, rightIndex]];

/** Both sides keep their settings, also the pan. Only the pan of the sends goes to the centre. */
export function getUnlinkChanges(state: MixerState, channelId: string): Changes {
  if (!isLinked(state, channelId)) return [];
  return getLinkedChannelIds(state, channelId).flatMap((id): Changes => [
    [`${id}.stereoIndex`, -1],
    ...(id.startsWith('a.') ? setMatrixPans(id, 0.5) : setSendPans(id, 0.5)),
  ]);
}
