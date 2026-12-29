import { beforeEach, expect, test } from 'vitest';
import mixerState from '../../tools/mock-mixer/state-ui24r.json';
import { canCopy, clipboardStore, copyChannel, getCommonParts, getOldValues, getPasteChanges, Part } from './copyPaste';
import { MixerState } from './muteState';

const real = mixerState as MixerState;
const ALL: Part[] = ['eq', 'gate', 'compressor', 'deEsser', 'aux', 'fx'];
const paste = (state: MixerState, from: string, to: string, parts: Part[]) => getPasteChanges(state, copyChannel(state, from), to, parts);

beforeEach(() => localStorage.clear());

test.each<[string, string, Part[]]>([
  ['i.0', 'i.1', ALL],
  ['i.0', 'l.0', ['eq', 'gate', 'compressor', 'aux', 'fx']],
  ['i.0', 'f.0', ['eq', 'gate', 'compressor', 'aux']],
  ['i.0', 's.0', ['eq', 'gate', 'compressor', 'fx']],
  ['i.0', 'a.0', ['gate', 'compressor']],
  ['a.0', 'a.1', ['eq', 'gate', 'compressor']],
  ['a.0', 'm', []],
  ['i.0', 'v.0', []],
])('parts from %s to %s', (from, to, parts) => expect(getCommonParts(from, to)).toEqual(parts));

test('the master, DCAs and nothing cannot be copied', () => expect(['m', 'v.0', '', 'i.0', 'a.3'].map(canCopy)).toEqual([false, false, false, true, true]));

test('only the selected parts, and never the level or the name', () => {
  const state: MixerState = { ...real, 'i.0.name': 'Tom', 'i.0.mix': 0.9, 'i.0.gain': 0.9, 'i.0.mute': 1, 'i.0.eq.b1.gain': 0.8, 'i.0.eq.prname': 'Tom', 'i.0.gate.thresh': 0.7, 'i.0.aux.1.value': 0.6 };
  expect(paste(state, 'i.0', 'i.1', ['eq']).sort()).toEqual([['i.1.eq.b1.gain', 0.8], ['i.1.eq.prname', 'Tom']]);
  expect(paste(state, 'i.0', 'i.1', ['gate', 'aux']).sort()).toEqual([['i.1.aux.1.value', 0.6], ['i.1.gate.thresh', 0.7]]);
  expect(paste(state, 'i.0', 'i.1', ALL).map(([path]) => path).filter(path => /name$|\.(mix|gain|mute)$/.test(path)).sort()).toEqual(['i.1.eq.b1.gain', 'i.1.eq.prname']);
});

test('only values that the target has', () => {
  const state: MixerState = { ...real, 'i.0.eq.lpf.freq': 0.3, 'i.0.eq.hpf.freq': 0.3 };
  expect(paste(state, 'i.0', 'p.0', ['eq']).sort()).toEqual([['p.0.eq.hpf.freq', 0.3], ['p.1.eq.hpf.freq', 0.3]]);
});

test('stereo pair: changes both sides, but not the pan of the sends', () => {
  const state: MixerState = { ...real, 'i.2.stereoIndex': 0, 'i.3.stereoIndex': 1, 'i.0.aux.1.value': 0.6, 'i.0.aux.1.pan': 0.2 };
  expect(paste(state, 'i.0', 'i.3', ['aux']).sort()).toEqual([['i.2.aux.1.value', 0.6], ['i.3.aux.1.value', 0.6]]);
  expect(paste(state, 'i.0', 'i.1', ['aux'])).toContainEqual(['i.1.aux.1.pan', 0.2]);
  const linked = { ...state, 'i.2.aux.1.pan': 0 };
  expect(paste(linked, 'i.2', 'i.1', ['aux'])).toEqual([]);
});

test('undo restores the old values', () => {
  const state: MixerState = { ...real, 'i.0.eq.b1.gain': 0.8, 'i.1.eq.b1.gain': 0.3 };
  const changes = paste(state, 'i.0', 'i.1', ALL);
  const pasted = { ...state, ...Object.fromEntries(changes) };
  expect({ ...pasted, ...Object.fromEntries(getOldValues(state, changes)) }).toEqual(state);
});

test('the clipboard is kept in the browser, and broken data is ignored', () => {
  const clipboard = copyChannel(real, 'i.0');
  clipboardStore.set(clipboard);
  expect(clipboardStore.get()).toEqual(clipboard);
  expect(clipboardStore.get()).toBe(clipboardStore.get());
  for (const text of ['{', '5', '{"channelId":3}', 'null']) {
    localStorage.setItem('clui.clipboard', text);
    expect(clipboardStore.get()).toBeNull();
  }
});
