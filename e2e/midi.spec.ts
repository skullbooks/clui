import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

declare global {
  interface Window {
    /** Controller without hardware: messages of the app, and a way to send and to unplug it */
    controller: { sent: number[][], send: (...data: number[]) => void, plug: (isConnected: boolean) => void };
  }
}

/** Chromium has no MIDI devices in a container, so the page gets one */
async function addController(page: Page, permission: 'granted' | 'prompt' | 'denied' = 'prompt') {
  await page.addInitScript(permission => {
    class Port extends EventTarget {
      manufacturer = 'Test';
      version = '1.0';
      name = 'D 700';
      state = 'connected';
      open = () => Promise.resolve(this);
      send = (data: number[]) => { window.controller.sent.push([...data]); };
    }
    const input = new Port();
    const output = new Port();
    const access = { inputs: new Map([['in', input]]), outputs: new Map([['out', output]]), onstatechange: null as (() => void) | null };
    window.controller = {
      sent: [],
      send: (...data) => input.dispatchEvent(Object.assign(new Event('midimessage'), { data: new Uint8Array(data) })),
      plug: isConnected => {
        input.state = output.state = isConnected ? 'connected' : 'disconnected';
        access.onstatechange?.();
      },
    };
    const query = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = descriptor =>
      (descriptor.name as string) === 'midi' ? Promise.resolve({ state: permission } as PermissionStatus) : query(descriptor);
    navigator.requestMIDIAccess = () => permission === 'denied'
      ? Promise.reject(new DOMException('', 'NotAllowedError'))
      : Promise.resolve(access as unknown as MIDIAccess);
  }, permission);
}

const getPanel = (page: Page) => page.getByRole('region', { name: 'MIDI controller' });

async function openSettings(page: Page) {
  await page.goto('/?view=system');
  await page.getByRole('button', { name: 'Settings' }).tap();
}

test('the messages of a controller are listed, and can be copied', async ({ page, context, mixer }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await addController(page);
  await openSettings(page);
  const panel = getPanel(page);
  await panel.getByRole('button', { name: 'Allow MIDI' }).tap();
  await expect(panel.getByRole('button', { name: 'D 700' })).toBeVisible();

  await page.evaluate(() => {
    const { send } = window.controller;
    send(0x90, 0x68, 0x7f);
    for (let position = 0; position <= 0x7f; position++) send(0xe0, 0x70, position);
    send(0x90, 0x68, 0);
    send(0x90, 0x12, 0x7f);
  });
  const list = panel.getByRole('log');
  await expect(list).toContainText('Fader 1 touched');
  await expect(list).toContainText('E0 70 00 ... E0 70 7F (128 messages)');
  await expect(list).toContainText('Mute 3 pressed');

  await panel.getByRole('button', { name: 'Copy list' }).tap();
  await expect(panel.getByRole('status')).toHaveText('Copied');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('Input: D 700, Test, 1.0');
  expect(text).toContain('Mute 3 pressed');
  expect(mixer.messages).toEqual([]);
});

test('the test moves the faders of the controller, and resets it again', async ({ page, mixer }) => {
  await addController(page, 'granted');
  await openSettings(page);
  // no question, because the user agreed before
  await getPanel(page).getByRole('button', { name: 'Test' }).tap();
  const getLastFader = () => page.evaluate(() => window.controller.sent.filter(([status]) => status === 0xe7).at(-1));
  await expect.poll(getLastFader).toEqual([0xe7, expect.any(Number), 0x71]);
  await expect.poll(getLastFader).toEqual([0xe7, 0, 0]);
  await expect(getPanel(page).getByRole('button', { name: 'Test' })).toBeEnabled();
  expect(mixer.messages).toEqual([]);
});

test('a controller can be unplugged and comes back', async ({ page }) => {
  await addController(page, 'granted');
  await openSettings(page);
  const device = getPanel(page).getByRole('button', { name: 'D 700' });
  await expect(device).toBeVisible();
  await page.evaluate(() => window.controller.plug(false));
  await expect(device).toBeHidden();
  await page.evaluate(() => window.controller.plug(true));
  await expect(device).toBeVisible();
  await page.evaluate(() => window.controller.send(0x90, 0x18, 0x7f));
  await expect(getPanel(page).getByRole('log')).toContainText('Select 1 pressed');
});

test('the settings do not overlap on a smaller screen', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await addController(page, 'granted');
  await openSettings(page);
  const list = await getPanel(page).getByRole('log').boundingBox();
  const keys = page.getByRole('group', { name: /^User keys of/ }).getByRole('button');
  for (const key of await keys.all()) {
    const { x, width } = (await key.boundingBox())!;
    expect(x + width).toBeLessThan(list!.x);
  }
});

test('a blocked access is explained', async ({ page }) => {
  await addController(page, 'denied');
  await openSettings(page);
  await getPanel(page).getByRole('button', { name: 'Allow MIDI' }).tap();
  await expect(getPanel(page).getByRole('status')).toContainText('The access is blocked');
});
