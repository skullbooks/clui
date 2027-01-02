import { act, fireEvent, render, screen, within } from '@testing-library/react';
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

const getStrip = (channelId: string) => document.querySelector(`[data-channel="${channelId}"]`) as HTMLElement;
const getButton = (channelId: string, name: 'SEL' | 'ON') => within(getStrip(channelId)).getByRole('button', { name });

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
  render(<App mixer={mixer} />);
  setState('SETD^i.0.mute^0');
  sent.length = 0;

  await userEvent.click(getButton('i.0', 'ON'));
  await userEvent.click(getButton('i.0', 'ON'));

  expect(sent).toEqual(['SETD^i.0.mute^1', 'SETD^i.0.mute^0']);
});

test('master strip controls the master bus', () => {
  render(<App mixer={mixer} />);
  setState('SETD^m.mix^0.5');
  sent.length = 0;

  fireEvent.keyDown(within(getStrip('m')).getByRole('slider', { name: 'Fader' }), { key: 'ArrowDown' });

  expect(sent).toEqual(['SETD^m.mix^0.49']);
});

test('switching the bank shows the other channels', async () => {
  render(<App mixer={mixer} />);
  expect(getStrip('i.0')).toBeInTheDocument();

  await userEvent.click(screen.getAllByRole('button', { name: 'Bank 2' })[0]);

  expect(getStrip('i.0')).toBeNull();
  expect(getStrip('i.8')).toBeInTheDocument();
});

test.each([
  ['i.0', 'Parametric EQ', true],
  ['f.0', 'Parametric EQ', true], // has no low-pass filter
  ['a.0', 'Graphic EQ', false],
  ['m', 'Graphic EQ', false],
])('channel view of %s has %s, sends: %s', async (channelId, eq, hasSends) => {
  render(<App mixer={mixer} />);
  if (channelId === 'f.0') await userEvent.click(screen.getAllByRole('button', { name: 'Bank 2' })[1]);
  await userEvent.click(getButton(channelId, 'SEL'));
  await userEvent.click(screen.getByRole('button', { name: 'Channel' }));

  expect(screen.getByRole('region', { name: eq })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Compressor' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Sends' }) !== null).toBe(hasSends);
});

test('ON button blinks when muted by a group, and opens the channel', async () => {
  render(<App mixer={mixer} />);
  setState('SETD^i.0.mgmask^1', 'SETD^mgmask^1');
  expect(getButton('i.0', 'ON')).toHaveClass('blink');

  sent.length = 0;

  await userEvent.click(getButton('i.0', 'ON'));
  expect(sent).toEqual(['SETD^i.0.forceunmute^1']);
  expect(getButton('i.0', 'ON')).not.toHaveClass('lit');
});

test('EQ knobs and EQ ON send values to the mixer', async () => {
  render(<App mixer={mixer} />);
  setState('SETD^i.0.eq.b2.gain^0.5', 'SETD^i.0.eq.bypass^0');
  await userEvent.click(getButton('i.0', 'SEL'));
  await userEvent.click(screen.getByRole('button', { name: 'Channel' }));
  sent.length = 0;

  const gain = screen.getByRole('slider', { name: 'Band 2 Gain' });
  fireEvent.keyDown(gain, { key: 'ArrowUp' });
  await userEvent.click(screen.getByRole('button', { name: 'EQ ON' }));

  expect(sent).toEqual(['SETD^i.0.eq.b2.gain^0.51', 'SETD^i.0.eq.bypass^1']);
  expect(gain).toHaveAttribute('aria-valuetext', '+0.4 dB');
});

test('user keys show and switch the mute groups', async () => {
  render(<App mixer={mixer} />);
  setState('SETS^mg.1.name^BAND', 'SETD^mgmask^0');
  sent.length = 0;

  await userEvent.click(screen.getByRole('button', { name: 'Mute group BAND' }));
  expect(sent).toEqual(['SETD^mgmask^2']);
  expect(screen.getByRole('button', { name: 'Mute group BAND' })).toHaveClass('lit');
});

test('master strip has no ON', () => {
  render(<App mixer={mixer} />);
  expect(getButton('m', 'ON')).toBeDisabled();
});

test('the key of the selected FX goes back to the last channel that was not an FX', async () => {
  render(<App mixer={mixer} />);
  const fxKey = (fx: number) => screen.getByRole('button', { name: `Open FX ${fx}` });
  const shown = () => document.querySelector('.channel-steps strong')?.textContent;
  await userEvent.click(screen.getByRole('button', { name: 'Channel' }));
  await userEvent.click(fxKey(1));
  // nothing was selected before
  await userEvent.click(fxKey(1));
  expect(shown()).toBe('FX 1');

  await userEvent.click(screen.getByRole('button', { name: 'Faders' }));
  await userEvent.click(getButton('i.2', 'SEL'));
  await userEvent.click(screen.getByRole('button', { name: 'Channel' }));
  await userEvent.click(fxKey(1));
  await userEvent.click(fxKey(2));
  expect(shown()).toBe('FX 2');
  await userEvent.click(fxKey(2));
  expect(shown()).toBe('CH 3');

  // steps from FX 1 to FX 2, and then to the last channel before the FX
  await userEvent.click(fxKey(1));
  await userEvent.click(screen.getByRole('button', { name: 'Next channel' }));
  expect(fxKey(2)).toHaveClass('lit');
  await userEvent.click(fxKey(2));
  expect(shown()).toBe('CH 3');
  await userEvent.click(fxKey(1));
  await userEvent.click(screen.getByRole('button', { name: 'Previous channel' }));
  expect(shown()).toBe('PLAYER R');
  await userEvent.click(fxKey(4));
  await userEvent.click(fxKey(4));
  expect(shown()).toBe('PLAYER R');
});

test('the system view starts with the recorder, and the order of the pages stays', async () => {
  render(<App mixer={mixer} />);
  await userEvent.click(screen.getByRole('button', { name: 'System' }));
  const pages = within(screen.getByRole('navigation', { name: 'System pages' })).getAllByRole('button');
  expect(pages.map(page => page.textContent)).toEqual(['Shows', 'Patch', 'Names', 'Recorder', 'Settings', 'Open channel window']);
  expect(pages[3]).toHaveClass('lit');
  expect(screen.getByRole('region', { name: 'Multitrack recorder' })).toBeInTheDocument();
});
