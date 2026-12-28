import { getChannelFeatures } from '../statics/channelFeatures';
import { getLinkedPaths } from './linkedPaths';
import { Changes, MixerState } from './muteState';

/** Group whose members can be edited, counts from 0 */
export interface Group {
  type: 'dca' | 'mute';
  index: number;
}

export function canBeMember(channelId: string, { type }: Group): boolean {
  const { dca, muteGroups } = getChannelFeatures(channelId);
  return !!(type === 'dca' ? dca : muteGroups);
}

export const isMember = (state: MixerState, channelId: string, { type, index }: Group) => type === 'dca'
  ? state[`${channelId}.vca`] === index
  : (Number(state[`${channelId}.mgmask`] ?? 0) & 1 << index) !== 0;

/** Add a channel to a group or remove it, together with the other side of a stereo link */
export function getMemberToggle(state: MixerState, channelId: string, group: Group): Changes {
  const { type, index } = group;
  const [path, value] = type === 'dca'
    ? [`${channelId}.vca`, isMember(state, channelId, group) ? -1 : index]
    : [`${channelId}.mgmask`, Number(state[`${channelId}.mgmask`] ?? 0) ^ 1 << index];
  const changes = getLinkedPaths(state, path).map((linked): Changes[number] => [linked, value]);
  // mute groups are part of the show, this tells all clients that it has to be saved
  return type === 'mute' ? [...changes, ['var.unsaved.mutegroups', 1]] : changes;
}
