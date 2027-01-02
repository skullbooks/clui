import { expect, test } from 'vitest';
import { decode, faderMessage, getResetMessages, getTestMessages, ledMessage, queryMessage, ringMessage, textMessage } from './mackie';

test('faders: both ends are reached with 10 bits and with 14 bits', () => {
  expect(decode([0xe0, 0x00, 0x00])).toEqual({ type: 'fader', channel: 0, value: 0 });
  expect(decode([0xe7, 0x70, 0x7f])).toEqual({ type: 'fader', channel: 7, value: 1 });
  expect(decode([0xe8, 0x7f, 0x7f])).toEqual({ type: 'fader', channel: 8, value: 1 });
  expect(decode([0xe9, 0x00, 0x00])).toBeNull();
});

test('a position comes back as the same value', () => {
  for (const value of [0, 0.25, 0.7654, 1]) {
    const message = faderMessage(3, value);
    expect(message[0]).toBe(0xe3);
    expect(message.every(byte => byte <= 0xff)).toBe(true);
    expect(message.slice(1).every(byte => byte <= 0x7f)).toBe(true);
    expect(decode(message)).toMatchObject({ channel: 3, value: expect.closeTo(value, 4) });
  }
  expect(faderMessage(0, 1.5)).toEqual(faderMessage(0, 1));
  expect(faderMessage(0, -1)).toEqual(faderMessage(0, 0));
});

test('a key is released by velocity 0 or by note off', () => {
  const key = { type: 'channelKey', key: 'mute', channel: 2 };
  expect(decode([0x90, 0x12, 0x7f])).toEqual({ ...key, isPressed: true });
  expect(decode([0x90, 0x12, 0x00])).toEqual({ ...key, isPressed: false });
  expect(decode([0x80, 0x12, 0x40])).toEqual({ ...key, isPressed: false });
});

test('keys of a channel, of the desk, and touched faders', () => {
  expect(decode([0x90, 0x00, 0x7f])).toMatchObject({ key: 'rec', channel: 0 });
  expect(decode([0x90, 0x0f, 0x7f])).toMatchObject({ key: 'solo', channel: 7 });
  expect(decode([0x90, 0x18, 0x7f])).toMatchObject({ key: 'select', channel: 0 });
  expect(decode([0x90, 0x27, 0x7f])).toMatchObject({ key: 'knob', channel: 7 });
  expect(decode([0x90, 0x2f, 0x7f])).toEqual({ type: 'key', name: 'Bank right', note: 0x2f, isPressed: true });
  expect(decode([0x90, 0x3d, 0x7f])).toMatchObject({ name: 'F8' });
  expect(decode([0x90, 0x68, 0x7f])).toEqual({ type: 'touch', channel: 0, isPressed: true });
  expect(decode([0x90, 0x70, 0x00])).toEqual({ type: 'touch', channel: 8, isPressed: false });
});

test('encoders and wheel count steps in both directions', () => {
  expect(decode([0xb0, 0x10, 0x01])).toEqual({ type: 'knob', channel: 0, steps: 1 });
  expect(decode([0xb0, 0x17, 0x43])).toEqual({ type: 'knob', channel: 7, steps: -3 });
  expect(decode([0xb0, 0x3c, 0x41])).toEqual({ type: 'jog', steps: -1 });
});

test('messages of other protocols have no meaning', () => {
  for (const message of [[0xb0, 0x07, 0x10], [0x91, 0x10, 0x7f], [0x90, 0x7f, 0x7f], [0xc0, 0x01], [0xf0, 0x00, 0xf7], [0xfe]]) {
    expect(decode(message)).toBeNull();
  }
});

test('LEDs, rings and the query', () => {
  expect(ledMessage(0x10, true)).toEqual([0x90, 0x10, 0x7f]);
  expect(ledMessage(0x10, false)).toEqual([0x90, 0x10, 0x00]);
  expect(ringMessage(7, 6)).toEqual([0xb0, 0x37, 6]);
  expect(queryMessage(0x15)).toEqual([0xf0, 0x00, 0x00, 0x66, 0x15, 0x00, 0xf7]);
});

test('text fills the 7 characters of its channel, in plain ASCII', () => {
  const getText = (message: number[]) => String.fromCharCode(...message.slice(7, -1));
  const message = textMessage(0x14, 1, 2, 'Kick');
  expect(message.slice(0, 7)).toEqual([0xf0, 0x00, 0x00, 0x66, 0x14, 0x12, 56 + 14]);
  expect(message.at(-1)).toBe(0xf7);
  expect(getText(message)).toBe('Kick   ');
  expect(getText(textMessage(0x14, 0, 0, 'Flöte groß'))).toBe('Flote g');
  expect(getText(textMessage(0x14, 0, 0, '♪ß'))).toBe('??     ');
});

test('the reset undoes everything of the test', () => {
  const getTargets = (messages: number[][]) => messages.map(message => message.slice(0, message[0] === 0xf0 ? 7 : message[0] >= 0xe0 ? 1 : 2).join());
  expect(getTargets(getResetMessages())).toEqual(getTargets(getTestMessages()));
  expect([...getTestMessages(), ...getResetMessages()].every(message => message.slice(1, -1).every(byte => byte <= 0x7f))).toBe(true);
});
