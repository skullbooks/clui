import { beforeEach, expect, test, vi } from 'vitest';
import { defaultLayout } from '../statics/config';
import { getLayout, parseLayout, saveLayout, withBank, withUserKey } from './layoutStore';
import { subscribeStorage } from './storage';

beforeEach(() => localStorage.clear());

test('broken data does not stop the app', () => {
  expect(parseLayout(null)).toEqual(defaultLayout);
  expect(parseLayout('{ broken')).toEqual(defaultLayout);
  expect(parseLayout('{"banks":{"leftBlock":[{"name":5}]},"userKeys":[{"type":"mute","group":99}]}')).toEqual(defaultLayout);
});

test('unknown channels are empty slots, and the number of slots stays', () => {
  const { channels } = parseLayout('{"banks":{"leftBlock":[{"name":"A","channels":["i.99","v.0"]}]}}').banks.leftBlock[0];
  expect(channels).toEqual([null, 'v.0', null, null, null, null, null, null]);
});

test('a stored layout with more slots than the block has is cut', () => {
  expect(parseLayout('{"banks":{"masterBlock":[{"name":"Master","channels":["m","i.0"]}]}}').banks.masterBlock[0].channels).toEqual(['m']);
});

test('changes are stored and reported', () => {
  const listener = vi.fn();
  const unsubscribe = subscribeStorage(listener);
  expect(getLayout()).toBe(getLayout());

  saveLayout(withUserKey(withBank(getLayout(), 'leftBlock', 1, { name: 'Band' }), 0, { type: 'tap', fx: null }));
  expect(listener).toHaveBeenCalledOnce();
  expect(getLayout().banks.leftBlock.map(bank => bank.name)).toEqual(['1-8', 'Band', '17-24', 'Line', 'User 1', 'User 2', 'User 3', 'User 4']);
  expect(getLayout().userKeys[0]).toEqual({ type: 'tap', fx: null });

  saveLayout(null);
  expect(getLayout()).toEqual(defaultLayout);
  unsubscribe();
});
