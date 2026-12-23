import { expect, test } from 'vitest';
import { isLedLit, LED_COUNT, LedMode } from './knobLeds';

const litLeds = (mode: LedMode, value: number) =>
  Array.from({ length: LED_COUNT }, (_, i) => i).filter(i => isLedLit(mode, i, value));

test('width: only the middle LED for the narrowest Q, all for the widest, always symmetric', () => {
  expect(litLeds('width', 1)).toEqual([12]);
  expect(litLeds('width', 0)).toHaveLength(LED_COUNT);
  expect(litLeds('width', 0.75)).toEqual([9, 10, 11, 12, 13, 14, 15]);
});

test('point: always 2 or 3 LEDs at the value', () => {
  expect(litLeds('point', 0.5)).toEqual([11, 12, 13]);
  for (let value = 0; value <= 1; value += 0.01) {
    expect([2, 3]).toContain(litLeds('point', value).length);
  }
});

test('center and fill', () => {
  expect(litLeds('center', 0.5)).toEqual([12]);
  expect(litLeds('center', 0.25)).toEqual([6, 7, 8, 9, 10, 11, 12]);
  expect(litLeds('fill', 0)).toEqual([0]);
  expect(litLeds('fill', 1)).toHaveLength(LED_COUNT);
  expect(litLeds('fillFromTop', 1)).toEqual([24]);
  expect(litLeds('fillFromTop', 0.875)).toEqual([21, 22, 23, 24]);
});
