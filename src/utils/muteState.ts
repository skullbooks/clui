/** `on`: audible, `muted`: channel mute, `indirect`: only muted by a mute group or VCA */
export type MuteState = 'on' | 'muted' | 'indirect';

/** Mute groups count from 0 */
export type MuteGroupId = number | 'all' | 'fx';

export type MixerState = Record<string, number | string | undefined>;

/** Values to send to the mixer */
export type Changes = [path: string, value: number][];

/*
 * The rules in this file were measured with a real Ui24R (firmware 3.5):
 * - a channel is silent if its own mute, one of its mute groups, its VCA, MUTE ALL, or MUTE FX (only FX) is active
 * - a VCA follows the same rules, so a VCA in an active mute group mutes its channels
 * - MUTE ALL affects every channel type, also subs, AUX and VCAs
 * - `forceunmute` beats all of them, also the mute of the channel itself
 * The mixer does not reset `forceunmute`, that is the job of the app.
 */

// "MUTE ALL" and "MUTE FX" are bits in the global mask, but not in the masks of the channels
const MUTE_ALL_BIT = 1 << 23;
const MUTE_FX_BIT = 1 << 22;

const getGroupBit = (group: MuteGroupId) => group === 'all' ? MUTE_ALL_BIT : group === 'fx' ? MUTE_FX_BIT : 1 << group;

/** Mute groups that affect the channel, as bit mask */
const getChannelMask = (state: MixerState, channelId: string) =>
  Number(state[`${channelId}.mgmask`] ?? 0) | MUTE_ALL_BIT | (channelId.startsWith('f.') ? MUTE_FX_BIT : 0);

/** zero-based VCA number, -1 if the channel is not assigned */
const getVca = (state: MixerState, channelId: string) => Number(state[`${channelId}.vca`] ?? -1);

/** Muted by a mute group or VCA, no matter if the channel is muted itself or force-unmuted */
function isIndirectlyMuted(state: MixerState, channelId: string): boolean {
  if ((Number(state.mgmask ?? 0) & getChannelMask(state, channelId)) !== 0) return true;
  const vca = getVca(state, channelId);
  return vca >= 0 && getMuteState(state, `v.${vca}`) !== 'on';
}

/** Find out if and why a channel is muted */
export function getMuteState(state: MixerState, channelId: string): MuteState {
  if (state[`${channelId}.forceunmute`]) return 'on';
  if (state[`${channelId}.mute`]) return 'muted';
  return isIndirectlyMuted(state, channelId) ? 'indirect' : 'on';
}

/**
 * What the ON button does, same as in the Soundcraft app: a channel that is muted by a group or VCA is opened
 * by `forceunmute`. Pressing it again returns it to the group.
 */
export function getMuteToggle(state: MixerState, channelId: string): Changes {
  const isOn = getMuteState(state, channelId) === 'on';
  const isIndirect = isIndirectlyMuted(state, channelId);

  return getLinkedChannelIds(state, channelId).flatMap((id): Changes => {
    if (!isOn) return [isIndirect ? [`${id}.forceunmute`, 1] : [`${id}.mute`, 0]];
    const changes: Changes = [];
    if (!isIndirect) changes.push([`${id}.mute`, 1]);
    if (state[`${id}.forceunmute`]) changes.push([`${id}.forceunmute`, 0]);
    return changes;
  });
}

export const isMuteGroupActive = (state: MixerState, group: MuteGroupId) =>
  (Number(state.mgmask ?? 0) & getGroupBit(group)) !== 0;

const getMutableChannelIds = (state: MixerState) =>
  Object.keys(state).flatMap(path => /^([ilpfsav]\.\d+)\.forceunmute$/.exec(path)?.[1] ?? []);

/** Switch a mute group and reset the `forceunmute` of the channels where it has no meaning any more */
export function getMuteGroupToggle(state: MixerState, group: MuteGroupId): Changes {
  const bit = getGroupBit(group);
  const mgmask = Number(state.mgmask ?? 0) ^ bit;
  const forced = getMutableChannelIds(state).filter(id => state[`${id}.forceunmute`]);

  if (mgmask & bit) {
    // a newly activated group mutes all its members, also the ones that were opened before
    const isMember = (id: string) => (getChannelMask(state, id) & bit) !== 0;
    const members = forced.filter(id => isMember(id) || (getVca(state, id) >= 0 && isMember(`v.${getVca(state, id)}`)));
    return [...members.map((id): Changes[number] => [`${id}.forceunmute`, 0]), ['mgmask', mgmask]];
  }

  const next = { ...state, mgmask };
  const released = forced.filter(id => !isIndirectlyMuted(next, id));
  // the user has opened these channels, so they stay open
  return [['mgmask', mgmask], ...released.flatMap((id): Changes => [[`${id}.mute`, 0], [`${id}.forceunmute`, 0]])];
}

/** All channels of a stereo link, or only the channel itself */
export function getLinkedChannelIds(state: MixerState, channelId: string): string[] {
  const [type, index] = channelId.split('.');
  switch (state[`${channelId}.stereoIndex`]) {
    case 0:
      return [channelId, `${type}.${Number(index) + 1}`];
    case 1:
      return [channelId, `${type}.${Number(index) - 1}`];
    default:
      return [channelId];
  }
}

/** CUE button. Only one channel at a time, unless the mixer is set to multiple solos. */
export function getSoloToggle(state: MixerState, channelId: string): Changes {
  const linked = getLinkedChannelIds(state, channelId);
  const value = state[`${channelId}.solo`] ? 0 : 1;
  const others = (value && !state['settings.multiplesolo'])
    ? Object.keys(state).filter(path => /^[ilpfsav]\.\d+\.solo$/.test(path) && state[path] && !linked.includes(path.slice(0, -5)))
    : [];
  return [...others.map((path): Changes[number] => [path, 0]), ...linked.map((id): Changes[number] => [`${id}.solo`, value])];
}
