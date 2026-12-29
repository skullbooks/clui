import { describe, expect, test } from 'vitest';
import mixerState from '../../tools/mock-mixer/state-ui24r.json';
import { MixerState } from './muteState';
import { getLinkChanges, getRightNeighbour, getUnlinkChanges } from './stereoLink';

const real = mixerState as MixerState;
const link = (state: MixerState, left: string) => ({ ...state, ...Object.fromEntries(getLinkChanges(state, left)) });

test.each([
  ['i.0', 'i.1'], ['i.1', 'i.2'], ['i.23', null], ['l.0', 'l.1'], ['p.1', null], ['a.8', 'a.9'], ['a.9', null], ['s.0', null], ['f.0', null], ['m', null],
])('right neighbour of %s', (left, right) => expect(getRightNeighbour(left)).toBe(right));

describe('link inputs', () => {
  const before: MixerState = {
    ...real,
    'i.2.mix': 0.3, 'i.2.mute': 1, 'i.2.mgmask': 5, 'i.2.vca': 2, 'i.2.eq.b2.gain': 0.9, 'i.2.eq.prname': 'Keys', 'i.2.aux.3.value': 0.4, 'i.2.delay': 0.01,
    'i.2.gain': 0.8, 'i.2.name': 'Keys L', 'i.2.color': 3, 'i.2.src': 'hw.7', 'i.2.invert': 1, 'i.2.pan': 0.4,
  };
  const after = link(before, 'i.2');

  test('the right one gets the settings of the left one', () => {
    for (const value of ['mix', 'mute', 'mgmask', 'vca', 'eq.b2.gain', 'eq.prname', 'aux.3.value', 'delay']) {
      expect(after[`i.3.${value}`], value).toBe(before[`i.2.${value}`]);
    }
    expect(after['var.unsaved.mutegroups']).toBe(1);
  });

  test('what belongs to the socket and the name stays', () => {
    for (const value of ['gain', 'name', 'color', 'src', 'invert']) expect(after[`i.3.${value}`], value).toBe(before[`i.3.${value}`]);
  });

  test('panned hard left and right, nothing else changes', () => {
    expect(['i.2', 'i.3'].map(id => [after[`${id}.stereoIndex`], after[`${id}.pan`], after[`${id}.aux.9.pan`]])).toEqual([[0, 0, 0], [1, 1, 1]]);
    const changed = Object.keys(after).filter(path => after[path] !== before[path] && !path.startsWith('i.3.'));
    expect(changed.filter(path => !/^i\.2\.(stereoIndex|pan|aux\.\d\.pan)$/.test(path))).toEqual(['var.unsaved.mutegroups']);
  });

  test('only values that the mixer knows, each of them once', () => {
    const paths = getLinkChanges(before, 'i.2').map(([path]) => path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.filter(path => !(path in real) && !path.startsWith('var.'))).toEqual([]);
  });

  test('unlink only puts the pan of the sends to the centre', () => {
    for (const id of ['i.2', 'i.3']) {
      const unlinked = { ...after, ...Object.fromEntries(getUnlinkChanges(after, id)) };
      expect(['i.2', 'i.3'].map(side => [unlinked[`${side}.stereoIndex`], unlinked[`${side}.pan`], unlinked[`${side}.aux.9.pan`]])).toEqual([[-1, 0, 0.5], [-1, 1, 0.5]]);
      expect(unlinked['i.3.mix']).toBe(0.3);
    }
  });
});

test('link AUX: the sends of all channels are the same', () => {
  const before: MixerState = { ...real, 'a.4.mix': 0.2, 'i.7.aux.4.value': 0.6, 'i.7.aux.4.pan': 0.7, 'f.1.aux.4.mute': 1, 'p.0.aux.4.post': 1, 's.0.mtx.4.value': 0.3 };
  const after = link(before, 'a.4');
  expect(['a.5.mix', 'i.7.aux.5.value', 'i.7.aux.5.pan', 'f.1.aux.5.mute', 'p.0.aux.5.post', 's.0.mtx.5.value'].map(path => after[path])).toEqual([0.2, 0.6, 0.7, 1, 1, 0.3]);
  expect([after['a.4.stereoIndex'], after['a.5.stereoIndex']]).toEqual([0, 1]);
  expect(getLinkChanges(before, 'a.4').filter(([path]) => !(path in real) && !path.startsWith('var.'))).toEqual([]);
  const paths = getLinkChanges(before, 'a.4').map(([path]) => path);
  expect(new Set(paths).size).toBe(paths.length);
  expect(getUnlinkChanges(after, 'a.5').filter(([path]) => !(path in real))).toEqual([]);
});

test('not possible', () => {
  expect(getLinkChanges(real, 'i.23')).toEqual([]);
  expect(getLinkChanges(real, 'l.0')).toEqual([]);
  expect(getLinkChanges({ ...real, 'i.1.stereoIndex': 0, 'i.2.stereoIndex': 1 }, 'i.0')).toEqual([]);
  expect(getUnlinkChanges(real, 'i.0')).toEqual([]);
});
