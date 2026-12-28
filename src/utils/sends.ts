import { getChannelFeatures } from '../statics/channelFeatures';
import { getMuteState, MixerState, MuteState } from './muteState';

/** Path of the send from a channel to a mix like `a.2` or `f.0`, `null` if there is none */
export function getSendPath(channelId: string, mix: string | null): string | null {
  if (!mix) return null;
  const [type, bus] = mix.split('.');
  const { auxSends, fxSends } = getChannelFeatures(channelId);
  if (type === 'a') return auxSends ? `${channelId}.aux.${bus}` : null;
  return fxSends ? `${channelId}.fx.${bus}` : null;
}

/** A muted channel also mutes its sends, if they are post fader or AUX sends are linked to the mute in the settings */
export function getSendMuteState(state: MixerState, channelId: string, sendPath: string): MuteState {
  if (state[`${sendPath}.mute`]) return 'muted';
  const follows = state[`${sendPath}.post`] || (sendPath.includes('.aux.') && state['settings.auxmutelink']);
  return (follows && getMuteState(state, channelId) !== 'on') ? 'indirect' : 'on';
}
