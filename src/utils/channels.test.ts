import { expect, test } from 'vitest';
import { ALL_CHANNELS, getNeighbour } from './channels';

test('steps through all channels and stops at both ends', () => {
  expect(getNeighbour('i.0', -1)).toBeUndefined();
  expect(getNeighbour('i.23', 1)).toBe('l.0');
  expect(getNeighbour('a.0', -1)).toBe('s.5');
  expect(getNeighbour('m', 1)).toBeUndefined();

  const visited = ['i.0'];
  for (let next = getNeighbour('i.0', 1); next; next = getNeighbour(next, 1)) visited.push(next);
  expect(visited).toEqual(ALL_CHANNELS);
});
