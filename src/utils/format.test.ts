import { expect, test } from 'vitest';
import { formatTime } from './format';

test('time has hours only if needed', () => {
  expect([-1, 0, 61.9, 3725].map(formatTime)).toEqual(['00:00', '00:00', '01:01', '1:02:05']);
});
