import { expect, test } from 'vitest';
import { toDevices } from './midiAccess';

const inputs = (...names: string[]) => names.map(name => ({ name, type: 'input' }) as MIDIInput);
const outputs = (...names: string[]) => names.map(name => ({ name, type: 'output' }) as MIDIOutput);
const getNames = (devices: ReturnType<typeof toDevices>) => devices.map(({ name, input, output }) => [name, input?.name, output?.name]);

test('input and output of a device are one entry, also with the names of Windows', () => {
  expect(getNames(toDevices(inputs('D 700', 'MIDIIN2 (D 700)'), outputs('MIDIOUT2 (D 700)', 'D 700')))).toEqual([
    ['D 700', 'D 700', 'D 700'],
    ['MIDIIN2 (D 700)', 'MIDIIN2 (D 700)', 'MIDIOUT2 (D 700)'],
  ]);
});

test('two devices of the same name are numbered', () => {
  const devices = toDevices(inputs('X-Touch', 'X-Touch'), outputs('X-Touch', 'X-Touch'));
  expect(devices.map(({ name }) => name)).toEqual(['X-Touch', 'X-Touch (2)']);
  expect(devices.every(({ input, output }) => input && output)).toBe(true);
});

test('a device with one direction stays in the list', () => {
  expect(getNames(toDevices(inputs('Keyboard'), outputs('Synth')))).toEqual([['Keyboard', 'Keyboard', undefined], ['Synth', undefined, 'Synth']]);
});
