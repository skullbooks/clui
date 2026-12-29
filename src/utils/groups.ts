import { ChannelFeatures, getChannelFeatures } from '../statics/channelFeatures';
import { getLinkedPaths } from './linkedPaths';
import { Changes, MixerState } from './muteState';

/** Group whose members can be edited, counts from 0 */
export interface Group {
  type: 'dca' | 'sub' | 'mute';
  index: number;
}

const FEATURES: Record<Group['type'], keyof ChannelFeatures> = { dca: 'dca', sub: 'subGroup', mute: 'muteGroups' };

/** A channel is in one DCA and in one sub group at most. The value is the number of the group, or -1. */
export const SINGLE_GROUP_VALUES = { dca: 'vca', sub: 'subgroup' } as const;

export const canBeMember = (channelId: string, { type }: Group): boolean => !!getChannelFeatures(channelId)[FEATURES[type]];

export const isMember = (state: MixerState, channelId: string, { type, index }: Group) => type === 'mute'
  ? (Number(state[`${channelId}.mgmask`] ?? 0) & 1 << index) !== 0
  : state[`${channelId}.${SINGLE_GROUP_VALUES[type]}`] === index;

/** Add a channel to a group or remove it, together with the other side of a stereo link */
export function getMemberToggle(state: MixerState, channelId: string, group: Group): Changes {
  const { type, index } = group;
  const [path, value] = type === 'mute'
    ? [`${channelId}.mgmask`, Number(state[`${channelId}.mgmask`] ?? 0) ^ 1 << index]
    : [`${channelId}.${SINGLE_GROUP_VALUES[type]}`, isMember(state, channelId, group) ? -1 : index];
  const changes = getLinkedPaths(state, path).map((linked): Changes[number] => [linked, value]);
  // mute groups are part of the show, this tells all clients that it has to be saved
  return type === 'mute' ? [...changes, ['var.unsaved.mutegroups', 1]] : changes;
}
