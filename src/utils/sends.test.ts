import { expect, test } from 'vitest';
import { getSendMuteState, getSendPath, isInGroupMix, isMix } from './sends';

test('finds the send of a channel', () => {
  expect(getSendPath('i.0', 'a.2')).toBe('i.0.aux.2');
  expect(getSendPath('i.0', 'f.1')).toBe('i.0.fx.1');
  expect(getSendPath('f.0', 'f.1')).toBeNull();
  expect(getSendPath('s.0', 'a.0')).toBeNull();
  expect(getSendPath('i.0', null)).toBeNull();
  expect(getSendPath('i.0', 's.1')).toBeNull();
  expect(getSendPath('i.0', 'v.1')).toBeNull();
});

test('a send follows the mute of the channel if it is post fader or linked', () => {
  const muted = { 'i.0.mute': 1 };
  expect(getSendMuteState(muted, 'i.0', 'i.0.aux.0')).toBe('on');
  expect(getSendMuteState({ ...muted, 'settings.auxmutelink': 1 }, 'i.0', 'i.0.aux.0')).toBe('indirect');
  expect(getSendMuteState({ ...muted, 'settings.auxmutelink': 1 }, 'i.0', 'i.0.fx.0')).toBe('on');
  expect(getSendMuteState({ ...muted, 'i.0.fx.0.post': 1 }, 'i.0', 'i.0.fx.0')).toBe('indirect');
  expect(getSendMuteState({ 'i.0.aux.0.mute': 1 }, 'i.0', 'i.0.aux.0')).toBe('muted');
});

test('sub groups and DCAs have members instead of sends', () => {
  const state = { 'i.0.subgroup': 1, 'i.0.vca': 2, 'a.0.vca': 2 };
  expect(isInGroupMix(state, 'i.0', 's.1')).toBe(true);
  expect(isInGroupMix(state, 'i.0', 's.0')).toBe(false);
  expect(isInGroupMix(state, 'a.0', 's.1')).toBeNull();
  expect(isInGroupMix(state, 'a.0', 'v.2')).toBe(true);
  expect(isInGroupMix(state, 'i.0', 'a.1')).toBeNull();
  expect(isInGroupMix(state, 'i.0', null)).toBeNull();
  expect(['a.0', 'f.0', 's.0', 'v.0', 'i.0', 'm', ''].map(isMix)).toEqual([true, true, true, true, false, false, false]);
});
