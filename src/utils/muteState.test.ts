import { describe, expect, test } from 'vitest';
import { Changes, getMuteGroupToggle, getMuteState, getMuteToggle, getSoloToggle, isMuteGroupActive, MixerState } from './muteState';

const MUTE_ALL = 1 << 23;
const MUTE_FX = 1 << 22;
const apply = (state: MixerState, changes: Changes) => ({ ...state, ...Object.fromEntries(changes) });

// measured with a real Ui24R, see tools/real-mixer/mute.mixer.ts
describe('who mutes a channel', () => {
  test.each<[string, MixerState, string, string]>([
    ['nothing', {}, 'i.0', 'on'],
    ['own mute', { 'i.0.mute': 1 }, 'i.0', 'muted'],
    ['own mute, forced open', { 'i.0.mute': 1, 'i.0.forceunmute': 1 }, 'i.0', 'on'],
    ['own mute and group', { 'i.0.mute': 1, 'i.0.mgmask': 1, mgmask: 1 }, 'i.0', 'muted'],
    ['group', { 'i.0.mgmask': 1, mgmask: 1 }, 'i.0', 'indirect'],
    ['other group', { 'i.0.mgmask': 2, mgmask: 1 }, 'i.0', 'on'],
    ['VCA', { 'i.0.vca': 2, 'v.2.mute': 1 }, 'i.0', 'indirect'],
    ['VCA in a group', { 'i.0.vca': 2, 'v.2.mgmask': 1, mgmask: 1 }, 'i.0', 'indirect'],
    ['VCA in a group, VCA forced open', { 'i.0.vca': 2, 'v.2.mgmask': 1, 'v.2.forceunmute': 1, mgmask: 1 }, 'i.0', 'on'],
    ['MUTE ALL on an input', { mgmask: MUTE_ALL }, 'i.0', 'indirect'],
    ['MUTE ALL on an AUX', { mgmask: MUTE_ALL }, 'a.0', 'indirect'],
    ['MUTE ALL on a sub group', { mgmask: MUTE_ALL }, 's.0', 'indirect'],
    ['MUTE FX on an FX', { mgmask: MUTE_FX }, 'f.0', 'indirect'],
    ['MUTE FX on an input', { mgmask: MUTE_FX }, 'i.0', 'on'],
  ])('%s', (_, state, channelId, expected) => expect(getMuteState(state, channelId)).toBe(expected));
});

describe('ON button', () => {
  test('switches the channel mute', () => {
    expect(getMuteToggle({}, 'i.0')).toEqual([['i.0.mute', 1]]);
    expect(getMuteToggle({ 'i.0.mute': 1 }, 'i.0')).toEqual([['i.0.mute', 0]]);
  });

  test('opens a channel although its group is muted, and returns it to the group', () => {
    const state: MixerState = { 'i.0.mgmask': 1, mgmask: 1, 'i.0.forceunmute': 0 };
    const opened = apply(state, getMuteToggle(state, 'i.0'));
    expect(getMuteState(opened, 'i.0')).toBe('on');
    expect(apply(opened, getMuteToggle(opened, 'i.0'))).toEqual(state);
  });

  test('works for both channels of a stereo link', () => {
    expect(getMuteToggle({ 'i.5.stereoIndex': 1 }, 'i.5')).toEqual([['i.5.mute', 1], ['i.4.mute', 1]]);
  });
});

describe('mute groups', () => {
  test('activating a group mutes channels that were opened before, also through a VCA', () => {
    const state: MixerState = { mgmask: 2, 'i.0.mgmask': 1, 'i.0.forceunmute': 1, 'i.1.vca': 0, 'i.1.forceunmute': 1, 'v.0.mgmask': 1, 'i.2.mgmask': 2, 'i.2.forceunmute': 1 };
    const next = apply(state, getMuteGroupToggle(state, 0));
    expect(isMuteGroupActive(next, 0)).toBe(true);
    expect(['i.0', 'i.1', 'i.2'].map(id => getMuteState(next, id))).toEqual(['indirect', 'indirect', 'on']);
  });

  test('releasing a group keeps opened channels open without forceunmute', () => {
    const state: MixerState = { mgmask: 1, 'i.0.mgmask': 1, 'i.0.mute': 1, 'i.0.forceunmute': 1 };
    const next = apply(state, getMuteGroupToggle(state, 0));
    expect(next).toMatchObject({ mgmask: 0, 'i.0.mute': 0, 'i.0.forceunmute': 0 });
  });

  test('keeps forceunmute while another group still mutes the channel', () => {
    const state: MixerState = { mgmask: 3, 'i.0.mgmask': 3, 'i.0.forceunmute': 1 };
    expect(getMuteGroupToggle(state, 0)).toEqual([['mgmask', 2]]);
  });

  test('MUTE ALL and MUTE FX', () => {
    expect(getMuteGroupToggle({ mgmask: 1 }, 'all')).toEqual([['mgmask', MUTE_ALL + 1]]);
    expect(getMuteGroupToggle({ 'i.0.forceunmute': 1, 'f.0.forceunmute': 1 }, 'fx')).toEqual([['f.0.forceunmute', 0], ['mgmask', MUTE_FX]]);
  });
});

test('CUE replaces the other solo, unless multiple solos are allowed', () => {
  expect(getSoloToggle({ 'i.0.solo': 0, 'i.1.solo': 1 }, 'i.0')).toEqual([['i.1.solo', 0], ['i.0.solo', 1]]);
  expect(getSoloToggle({ 'i.1.solo': 1, 'settings.multiplesolo': 1 }, 'i.0')).toEqual([['i.0.solo', 1]]);
  expect(getSoloToggle({ 'i.0.solo': 1, 'i.1.solo': 1 }, 'i.0')).toEqual([['i.0.solo', 0]]);
});
