import { getChannelFeatures } from '../statics/channelFeatures';
import { canBeMember, Group, isMember } from './groups';
import { getMuteState, MixerState, MuteState } from './muteState';

/** Path of the send from a channel to a mix like `a.2` or `f.0`, `null` if there is none */
export function getSendPath(channelId: string, mix: string | null): string | null {
  if (!mix) return null;
  const [type, bus] = mix.split('.');
  const { auxSends, fxSends } = getChannelFeatures(channelId);
  if (type === 'a') return auxSends ? `${channelId}.aux.${bus}` : null;
  if (type === 'f') return fxSends ? `${channelId}.fx.${bus}` : null;
  return null;
}

/** Everything that "sends on fader" can show */
export const isMix = (channelId: string) => /^[afsv]\./.test(channelId);

/**
 * Sub groups and DCAs have no sends: a channel is a member or not, and its own fader is the level in the group.
 * @returns null if the mix is no group, or the channel can never be a member
 */
export function isInGroupMix(state: MixerState, channelId: string, mix: string | null): boolean | null {
  const [type, index] = (mix ?? '').split('.');
  if (type !== 's' && type !== 'v') return null;
  const group: Group = { type: type === 's' ? 'sub' : 'dca', index: Number(index) };
  return canBeMember(channelId, group) ? isMember(state, channelId, group) : null;
}

/** A muted channel also mutes its sends, if they are post fader or AUX sends are linked to the mute in the settings */
export function getSendMuteState(state: MixerState, channelId: string, sendPath: string): MuteState {
  if (state[`${sendPath}.mute`]) return 'muted';
  const follows = state[`${sendPath}.post`] || (sendPath.includes('.aux.') && state['settings.auxmutelink']);
  return (follows && getMuteState(state, channelId) !== 'on') ? 'indirect' : 'on';
}
