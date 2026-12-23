import { expect, test } from 'vitest';
import { getLinkedChannelIds, getMuteState } from './muteState';

const MUTE_ALL = 1 << 23;
const MUTE_FX = 1 << 22;

test.each([
  ['nothing set', 'i.0', {}, 'on'],
  ['own mute', 'i.0', { 'i.0.mute': 1 }, 'muted'],
  ['mute group of the channel', 'i.0', { mgmask: 2, 'i.0.mgmask': 2 }, 'indirect'],
  ['other mute group', 'i.0', { mgmask: 1, 'i.0.mgmask': 2 }, 'on'],
  ['own mute wins over group', 'i.0', { mgmask: 1, 'i.0.mgmask': 1, 'i.0.mute': 1 }, 'muted'],
  ['MUTE ALL', 'i.0', { mgmask: MUTE_ALL }, 'indirect'],
  ['MUTE FX on FX', 'f.0', { mgmask: MUTE_FX }, 'indirect'],
  ['MUTE FX on input', 'i.0', { mgmask: MUTE_FX }, 'on'],
  ['muted VCA', 'i.0', { 'i.0.vca': 2, 'v.2.mute': 1 }, 'indirect'],
  ['VCA muted by group', 'i.0', { 'i.0.vca': 0, 'v.0.mgmask': 1, mgmask: 1 }, 'indirect'],
  ['not assigned to the muted VCA', 'i.0', { 'i.0.vca': -1, 'v.0.mute': 1 }, 'on'],
  ['forceunmute overrides everything', 'i.0', { 'i.0.forceunmute': 1, 'i.0.mute': 1, mgmask: MUTE_ALL }, 'on'],
])('%s', (_, channelId, state, expected) => {
  expect(getMuteState(state, channelId)).toBe(expected);
});

test('stereo link', () => {
  expect(getLinkedChannelIds({ 'i.2.stereoIndex': 0 }, 'i.2')).toEqual(['i.2', 'i.3']);
  expect(getLinkedChannelIds({ 'i.3.stereoIndex': 1 }, 'i.3')).toEqual(['i.3', 'i.2']);
  expect(getLinkedChannelIds({ 'i.2.stereoIndex': -1 }, 'i.2')).toEqual(['i.2']);
});
