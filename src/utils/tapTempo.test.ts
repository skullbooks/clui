import { expect, test } from 'vitest';
import { getTempoPaths, TapTempo } from './tapTempo';

test('needs three taps, and starts again after a pause', () => {
  const tempo = new TapTempo();
  expect([0, 500, 1000, 1500].map(time => tempo.tap(time))).toEqual([null, null, 120, 120]);
  expect([10_000, 10_600, 11_200].map(time => tempo.tap(time))).toEqual([null, null, 100]);
});

test('follows a new tempo', () => {
  const tempo = new TapTempo();
  let time = 0;
  for (let i = 0; i < 8; i++) tempo.tap(time += 500);
  let bpm: number | null = null;
  for (let i = 0; i < 6; i++) bpm = tempo.tap(time += 1000);
  expect(bpm).toBe(60);
});

test('only changes delays', () => {
  const state = { 'f.0.fxtype': 0, 'f.1.fxtype': 1, 'f.2.fxtype': 1, 'f.3.fxtype': 3 };
  expect(getTempoPaths(state, null)).toEqual(['f.1.bpm', 'f.2.bpm']);
  expect(getTempoPaths(state, 2)).toEqual(['f.2.bpm']);
  expect(getTempoPaths(state, 0)).toEqual([]);
});
