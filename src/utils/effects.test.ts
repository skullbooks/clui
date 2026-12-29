import { expect, test } from 'vitest';
import { ALLOWED_EFFECTS, bpmToPosition, CHORUS, DELAY, DELAY_NOTES, EFFECT_PARAMS, getDefault, getEffectChange, getNoteMs, isDelayNote, positionToBpm, REVERB, ROOM } from './effects';

const show = (type: number, caption: string, value: number) => EFFECT_PARAMS[type].find(param => param.caption === caption)!.format(value);

test('shows the same values as the Soundcraft app', () => {
  expect([0, 1].map(value => show(REVERB, 'Time', value))).toEqual(['300 ms', '8.00 s']);
  expect([0, 1].map(value => show(ROOM, 'Time', value))).toEqual(['100 ms', '1.00 s']);
  expect([0, 0.5, 1].map(value => show(REVERB, 'Pre-delay', value))).toEqual(['0.0 ms', '13 ms', '50 ms']);
  expect([0, 1].map(value => show(REVERB, 'HPF', value))).toEqual(['20 Hz', '5.00 k']);
  expect([0, 1].map(value => show(REVERB, 'LPF', value))).toEqual(['400 Hz', '22.05 k']);
  expect([0, 0.5, 1].map(value => show(DELAY, 'Time', value))).toEqual(['100 ms', '562 ms', '1.00 s']);
  expect(show(DELAY, 'LPF', 0)).toBe('20 Hz');
  expect([0, 0.5, 1].map(value => show(CHORUS, 'Detune', value))).toEqual(['-100 ct', '0 ct', '100 ct']);
});

test('every type has a name for each knob and a default', () => {
  for (const type of ALLOWED_EFFECTS.flat()) {
    const numbers = EFFECT_PARAMS[type].map(({ number }) => number);
    expect(new Set(numbers).size).toBe(numbers.length);
    for (const number of numbers) expect(getDefault(type, number)).toBeTypeOf('number');
  }
});

test('the effect is off while its type changes', () => {
  const changes = getEffectChange(1, DELAY);
  expect(changes.slice(0, 2)).toEqual([['f.1.bypass', 1], ['f.1.fxtype', -1]]);
  expect(changes.slice(-2)).toEqual([['f.1.fxtype', DELAY], ['f.1.bypass', 0]]);
  expect(changes).toContainEqual(['f.1.par3', 0.3]);
});

test('notes and tempo of the delay', () => {
  const quarter = DELAY_NOTES.find(({ text }) => text === '1/4')!;
  expect(quarter.value).toBe(0.125);
  expect(isDelayNote(0, 0.125, quarter.value)).toBe(true);
  expect(getNoteMs(quarter.value, 120)).toBe(125);
  expect(getNoteMs(1, 60)).toBe(2000);
  expect(isDelayNote(0.3, 0.125, quarter.value)).toBe(false);
  expect([20, 120, 400].map(bpm => positionToBpm(bpmToPosition(bpm)))).toEqual([20, 120, 400]);
});
