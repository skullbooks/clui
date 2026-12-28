import { expect, test } from 'vitest';
import { canBeMember, getMemberToggle, isMember } from './groups';

test('a channel is in one DCA at most', () => {
  expect(getMemberToggle({ 'i.0.vca': 2 }, 'i.0', { type: 'dca', index: 1 })).toEqual([['i.0.vca', 1]]);
  expect(getMemberToggle({ 'i.0.vca': 1 }, 'i.0', { type: 'dca', index: 1 })).toEqual([['i.0.vca', -1]]);
});

test('a channel is in one sub group at most, also on the other side of a stereo link', () => {
  const state = { 'i.0.subgroup': 0, 'i.0.stereoIndex': 0 };
  expect(getMemberToggle(state, 'i.0', { type: 'sub', index: 3 })).toEqual([['i.0.subgroup', 3], ['i.1.subgroup', 3]]);
  expect(getMemberToggle(state, 'i.0', { type: 'sub', index: 0 })).toEqual([['i.0.subgroup', -1], ['i.1.subgroup', -1]]);
  expect(['i.0', 'f.0', 'a.0', 's.0', 'v.0'].map(id => canBeMember(id, { type: 'sub', index: 0 }))).toEqual([true, true, false, false, false]);
});

test('a channel can be in several mute groups', () => {
  const state = { 'i.0.mgmask': 1, 'i.0.stereoIndex': 0 };
  expect(isMember(state, 'i.0', { type: 'mute', index: 0 })).toBe(true);
  expect(getMemberToggle(state, 'i.0', { type: 'mute', index: 2 })).toEqual([['i.0.mgmask', 5], ['i.1.mgmask', 5], ['var.unsaved.mutegroups', 1]]);
});

test('sub groups have no DCA, the master has no groups', () => {
  expect(canBeMember('s.0', { type: 'dca', index: 0 })).toBe(false);
  expect(canBeMember('s.0', { type: 'mute', index: 0 })).toBe(true);
  expect(canBeMember('m', { type: 'mute', index: 0 })).toBe(false);
});
