import { expect, test } from 'vitest';
import { addMessage, formatLine, MonitorLine } from './monitor';

const record = (...messages: number[][]) => messages.reduce<MonitorLine[]>((lines, data) => addMessage(lines, new Uint8Array(data)), []);

test('a movement is one line with the first and the last message', () => {
  const lines = record([0x90, 0x68, 0x7f], [0xe0, 0, 0], [0xe0, 0, 0x20], [0xe0, 0x70, 0x7f], [0x90, 0x68, 0]);
  expect(lines.map(({ text }) => text)).toEqual(['Fader 1 touched', 'Fader 1 100.0 %', 'Fader 1 let go']);
  expect(formatLine(lines[1])).toBe(`${'Fader 1 100.0 %'.padEnd(24)} E0 00 00 ... E0 70 7F (3 messages)`);
});

test('each press of a key is a line', () => {
  expect(record([0x90, 0x10, 0x7f], [0x90, 0x10, 0], [0x90, 0x10, 0x7f], [0x90, 0x2e, 0x7f]).map(({ text }) => text))
    .toEqual(['Mute 1 pressed', 'Mute 1 released', 'Mute 1 pressed', 'Bank left pressed']);
});

test('two controls do not share a line, also when they are unknown', () => {
  expect(record([0xb0, 0x10, 1], [0xb0, 0x11, 0x41]).map(({ text }) => text)).toEqual(['Encoder 1 +1', 'Encoder 2 -1']);
  const unknown = record([0xb0, 0x07, 1], [0xb0, 0x07, 2], [0xb0, 0x08, 2], [0xf0, 0, 0, 0xf7], [0xf0, 0, 1, 0xf7]);
  expect(unknown.map(({ count }) => count)).toEqual([2, 1, 1, 1]);
  expect(formatLine(unknown[2])).toContain('F0 00 00 F7');
});

test('the list has an end, and the IDs stay unique', () => {
  const lines = record(...Array.from({ length: 600 }, (_, i) => [0x90, 0x10, i % 2 ? 0 : 0x7f]));
  expect(lines).toHaveLength(500);
  expect(new Set(lines.map(({ id }) => id)).size).toBe(500);
});
