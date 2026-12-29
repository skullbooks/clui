import { expect, test } from 'vitest';
import state from '../../tools/mock-mixer/state-ui24r.json';
import { isPatchPossible, PATCHES } from './patch';

test('all targets exist in the mixer, and the factory patch can be shown', () => {
  for (const { targets, groups } of Object.values(PATCHES)) {
    const sources = groups.flatMap(group => group.sources.map(({ id }) => id));
    expect(new Set(sources).size).toBe(sources.length);
    for (const { id } of targets) {
      const source = (state as Record<string, unknown>)[id];
      expect(source === 'none' || sources.includes(`${source}`), `${id} = ${source}`).toBe(true);
    }
  }
});

test('channels 21 to 24 cannot get the USB recording', () => {
  expect(isPatchPossible('i.19.src', 'ua.0')).toBe(true);
  expect(isPatchPossible('i.20.src', 'ua.0')).toBe(false);
  expect(isPatchPossible('i.20.src', 'hw.0')).toBe(true);
});
