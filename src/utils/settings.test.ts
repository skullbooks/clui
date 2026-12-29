import { beforeEach, expect, test } from 'vitest';
import { forgetMixer, formatMixer, getMixerAddress, MIXERS_KEY, parseMixers, rememberMixer, renameMixer, saveMixerAddress } from './settings';

beforeEach(() => localStorage.clear());

const getMixers = () => parseMixers(localStorage.getItem(MIXERS_KEY));

test('mixer address is stored without protocol and path, there is no default', () => {
  expect(getMixerAddress()).toBe('');
  saveMixerAddress(' http://10.0.0.5/mixer.html ');
  expect(getMixerAddress()).toBe('10.0.0.5');
  saveMixerAddress('');
  expect(getMixerAddress()).toBe('');
});

test('known mixers: the last connected one is first, and keeps its name', () => {
  rememberMixer('10.0.0.5');
  renameMixer('10.0.0.5', 'Church');
  rememberMixer('10.0.0.6');
  expect(getMixers()).toEqual([{ address: '10.0.0.6', name: '' }, { address: '10.0.0.5', name: 'Church' }]);

  rememberMixer('10.0.0.5');
  expect(getMixers().map(({ address }) => address)).toEqual(['10.0.0.5', '10.0.0.6']);
  expect(formatMixer('10.0.0.5')).toBe('Church (10.0.0.5)');
  expect(formatMixer('10.0.0.6')).toBe('10.0.0.6');

  forgetMixer('10.0.0.5');
  expect(getMixers()).toEqual([{ address: '10.0.0.6', name: '' }]);
});

test('broken entries of the storage are ignored', () => {
  expect(parseMixers('{')).toEqual([]);
  expect(parseMixers('{"address":"a"}')).toEqual([]);
  expect(parseMixers('[null, 1, {"name":"x"}, {"address":"10.0.0.5","name":3}]')).toEqual([{ address: '10.0.0.5', name: '' }]);
});
