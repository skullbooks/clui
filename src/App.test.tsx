import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { beforeEach, expect, test } from 'vitest';
import App from './App';

/** WebSocket that never connects: the tests feed the state directly */
class OfflineWebSocket {
  readyState = 0;
  close() {}
  send() {}
}

let mixer: SoundcraftUI;
let sent: string[];

/** Outbound messages also go into the library's state, so this works like a value from the mixer */
const setState = (...messages: string[]) =>
  act(() => messages.forEach(message => mixer.conn.sendMessage(message)));

const button = (container: HTMLElement, className: string) =>
  container.querySelector(`.${CSS.escape(className)}`) as HTMLButtonElement;

beforeEach(() => {
  mixer = new SoundcraftUI({
    targetIP: 'offline',
    webSocketCtor: OfflineWebSocket as unknown as typeof WebSocket,
  });
  mixer.conn.sendMessage('SETS^model^ui24');
  sent = [];
  mixer.conn.outbound$.subscribe(message => sent.push(message));
});

test('shows channel name and fader level from the mixer', () => {
  render(<App mixer={mixer} />);
  setState('SETS^i.0.name^Kick', 'SETD^i.0.mix^0.7647058824');

  expect(screen.getByText('Kick')).toBeInTheDocument();
  expect(screen.getByText('0 dB', { selector: 'div' })).toBeInTheDocument();
});

test('ON button toggles mute', async () => {
  const { container } = render(<App mixer={mixer} />);
  setState('SETD^i.0.mute^0');
  sent.length = 0;

  await userEvent.click(button(container, 'i.0-muteBtn'));
  await userEvent.click(button(container, 'i.0-muteBtn'));

  expect(sent).toEqual(['SETD^i.0.mute^1', 'SETD^i.0.mute^0']);
});

test('master strip controls the master bus', () => {
  const { container } = render(<App mixer={mixer} />);
  setState('SETD^m.mix^0.5');
  sent.length = 0;

  const handle = container.querySelector(`.${CSS.escape('m-channelFader')} [role=slider]`)!;
  fireEvent.keyDown(handle, { key: 'Home', keyCode: 36 });

  expect(sent).toEqual(['SETD^m.mix^0']);
});

test('switching the bank shows the other channels', async () => {
  const { container } = render(<App mixer={mixer} />);
  expect(button(container, 'i.0-selectBtn')).toBeInTheDocument();

  await userEvent.click(screen.getAllByRole('menuitem', { name: '2' })[0]);

  expect(button(container, 'i.0-selectBtn')).toBeNull();
  expect(button(container, 'i.8-selectBtn')).toBeInTheDocument();
});

test.each([
  ['i.0', true],
  ['f.0', true], // has no low-pass filter
  ['a.0', false],
  ['m', false],
])('channel view of %s: parametric EQ available = %s', async (channelId, hasEq) => {
  const { container } = render(<App mixer={mixer} />);
  if (channelId === 'f.0') await userEvent.click(screen.getAllByRole('menuitem', { name: '2' })[1]);
  await userEvent.click(button(container, `${channelId}-selectBtn`));
  await userEvent.click(screen.getByRole('menuitem', { name: 'C' }));

  expect(screen.queryByText('Parametric EQ') !== null).toBe(hasEq);
  expect(screen.queryByText('This channel has no parametric EQ.') === null).toBe(hasEq);
});

test('ON button blinks when muted by a group, and mutes a force-unmuted channel', async () => {
  const { container } = render(<App mixer={mixer} />);
  setState('SETD^i.0.mgmask^1', 'SETD^mgmask^1');
  expect(button(container, 'i.0-muteBtn')).toHaveClass('mute-indirect');

  setState('SETD^i.0.forceunmute^1');
  expect(button(container, 'i.0-muteBtn')).not.toHaveClass('mute-indirect');
  sent.length = 0;

  await userEvent.click(button(container, 'i.0-muteBtn'));
  expect(sent).toEqual(['SETD^i.0.mute^1', 'SETD^i.0.forceunmute^0']);
});

test('EQ knobs and EQ ON send values to the mixer', async () => {
  const { container } = render(<App mixer={mixer} />);
  setState('SETD^i.0.eq.b2.gain^0.5', 'SETD^i.0.eq.bypass^0');
  await userEvent.click(button(container, 'i.0-selectBtn'));
  await userEvent.click(screen.getByRole('menuitem', { name: 'C' }));
  sent.length = 0;

  const gain = screen.getByRole('slider', { name: 'Band 2 Gain' });
  fireEvent.keyDown(gain, { key: 'ArrowUp' });
  await userEvent.click(screen.getByRole('button', { name: 'EQ ON' }));

  expect(sent).toEqual(['SETD^i.0.eq.b2.gain^0.51', 'SETD^i.0.eq.bypass^1']);
  expect(gain).toHaveAttribute('aria-valuetext', '+0.4 dB');
});
