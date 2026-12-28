import { beforeEach, expect, test } from 'vitest';
import { getMixerAddress, saveMixerAddress } from './settings';

beforeEach(() => localStorage.clear());

test('mixer address is stored without protocol and path, empty is the default', () => {
  saveMixerAddress(' http://10.0.0.5/mixer.html ');
  expect(getMixerAddress()).toBe('10.0.0.5');
  saveMixerAddress('');
  expect(getMixerAddress()).toBe(import.meta.env.VITE_MIXER_IP);
});
