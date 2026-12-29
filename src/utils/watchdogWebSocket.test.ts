import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SILENCE_TIMEOUT, WatchdogWebSocket } from './watchdogWebSocket';

class FakeSocket {
  static last: FakeSocket;
  onopen?: (e: unknown) => void;
  onmessage?: (e: unknown) => void;
  onclose?: (e: unknown) => void;
  readyState = 1;
  send = vi.fn();
  close = vi.fn();
  constructor() { FakeSocket.last = this; }
}

beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('WebSocket', FakeSocket); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test('closes when no message arrives any more', () => {
  const socket = new WatchdogWebSocket('ws://mixer');
  const onclose = socket.onclose = vi.fn();
  FakeSocket.last.onopen?.({});

  for (let i = 0; i < 5; i++) {
    vi.advanceTimersByTime(SILENCE_TIMEOUT - 100);
    FakeSocket.last.onmessage?.({ data: '2::' });
  }
  expect(onclose).not.toHaveBeenCalled();

  vi.advanceTimersByTime(SILENCE_TIMEOUT);
  expect(onclose).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ wasClean: false }));
  expect(FakeSocket.last.close).toHaveBeenCalled();
});

test('gives up a connection attempt without an answer', () => {
  const socket = new WatchdogWebSocket('ws://mixer');
  const onclose = socket.onclose = vi.fn();
  vi.advanceTimersByTime(SILENCE_TIMEOUT);
  expect(onclose).toHaveBeenCalledOnce();
});

test('forgets values that were changed while offline, but sends requests', () => {
  const socket = new WatchdogWebSocket('ws://mixer');
  socket.onopen = () => { socket.send('3:::SETD^i.0.mix^1'); socket.send('3:::SHOWLIST'); };
  FakeSocket.last.onopen?.({});
  expect(FakeSocket.last.send.mock.calls).toEqual([['3:::SHOWLIST']]);

  socket.send('3:::SETD^i.0.mix^0.5');
  expect(FakeSocket.last.send).toHaveBeenLastCalledWith('3:::SETD^i.0.mix^0.5');
});
