import { expect, test } from 'vitest';
import { getSendMuteState, getSendPath } from './sends';

test('finds the send of a channel', () => {
  expect(getSendPath('i.0', 'a.2')).toBe('i.0.aux.2');
  expect(getSendPath('i.0', 'f.1')).toBe('i.0.fx.1');
  expect(getSendPath('f.0', 'f.1')).toBeNull();
  expect(getSendPath('s.0', 'a.0')).toBeNull();
  expect(getSendPath('i.0', null)).toBeNull();
});

test('a send follows the mute of the channel if it is post fader or linked', () => {
  const muted = { 'i.0.mute': 1 };
  expect(getSendMuteState(muted, 'i.0', 'i.0.aux.0')).toBe('on');
  expect(getSendMuteState({ ...muted, 'settings.auxmutelink': 1 }, 'i.0', 'i.0.aux.0')).toBe('indirect');
  expect(getSendMuteState({ ...muted, 'settings.auxmutelink': 1 }, 'i.0', 'i.0.fx.0')).toBe('on');
  expect(getSendMuteState({ ...muted, 'i.0.fx.0.post': 1 }, 'i.0', 'i.0.fx.0')).toBe('indirect');
  expect(getSendMuteState({ 'i.0.aux.0.mute': 1 }, 'i.0', 'i.0.aux.0')).toBe('muted');
});
