/** `on`: audible, `muted`: channel mute, `indirect`: only muted by a mute group or VCA */
export type MuteState = 'on' | 'muted' | 'indirect';

type MixerState = Record<string, number | string | undefined>;

// "MUTE ALL" and "MUTE FX" are bits in the global mask, but not in the masks of the channels
const MUTE_ALL_BIT = 1 << 23;
const MUTE_FX_BIT = 1 << 22;
/** Assumption, not checked with a real mixer yet: MUTE ALL affects sources, but no outputs, subs or VCAs */
const MUTE_ALL_CHANNEL_TYPES = ['i', 'l', 'p', 'f'];

function isMutedByGroup(state: MixerState, channelId: string): boolean {
  const type = channelId.split('.')[0];
  let mask = Number(state[`${channelId}.mgmask`] ?? 0);
  if (MUTE_ALL_CHANNEL_TYPES.includes(type)) mask |= MUTE_ALL_BIT;
  if (type === 'f') mask |= MUTE_FX_BIT;
  return (Number(state.mgmask ?? 0) & mask) !== 0;
}

/**
 * Find out if and why a channel is muted.
 * `forceunmute` is what the Soundcraft app sets when the user unmutes a single channel
 * of a muted group. It overrides all other mutes.
 */
export function getMuteState(state: MixerState, channelId: string): MuteState {
  if (state[`${channelId}.forceunmute`]) return 'on';
  if (state[`${channelId}.mute`]) return 'muted';
  if (isMutedByGroup(state, channelId)) return 'indirect';

  // zero-based VCA number, -1 if the channel is not assigned
  const vca = Number(state[`${channelId}.vca`] ?? -1);
  if (vca >= 0 && getMuteState(state, `v.${vca}`) !== 'on') return 'indirect';

  return 'on';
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
