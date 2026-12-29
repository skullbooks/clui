import { startMockMixer } from '../tools/mock-mixer/server.mjs';
import { expect, test } from './fixtures';

test('locks the controls when nothing arrives any more, and does not send old moves later', async ({ page, mixer, mixerPort, touch }) => {
  mixer.state['i.0.mix'] = 0.5;
  await page.goto('/');
  const fader = page.locator('[data-channel="i.0"]').getByRole('slider', { name: 'Fader' });
  await expect(fader).toHaveAttribute('aria-valuenow', '50');

  await touch.down(fader);
  await touch.move({ x: 0, y: -40 });
  mixer.freeze();
  await expect(page.getByText('Connection lost')).toBeVisible();
  // the finger is still on the fader
  await touch.move({ x: 0, y: -80 });
  await touch.up();

  await mixer.stop();
  const restarted = await startMockMixer(mixerPort);
  try {
    restarted.state['i.0.mix'] = 0.25;
    await expect(page.getByText('Connection lost')).toBeHidden({ timeout: 10_000 });
    await expect(fader).toHaveAttribute('aria-valuenow', '25');
    expect(restarted.messages).toEqual([]);
  } finally {
    await restarted.stop();
  }
});

test('asks for the address at the first start, and other addresses can be entered', async ({ page, mixerPort }) => {
  const sockets: string[] = [];
  page.on('websocket', socket => sockets.push(socket.url()));
  await page.goto('/');
  await expect(page.getByRole('alert')).toBeHidden();
  await page.evaluate(() => localStorage.clear());
  sockets.length = 0;
  await page.reload();
  await expect(page.getByText('Connect to a mixer')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Connect' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Known mixers' })).toBeHidden();
  expect(sockets).toEqual([]);

  await page.getByLabel('Mixer address').fill('localhost:1');
  await page.getByRole('button', { name: 'Connect' }).tap();
  await expect(page.getByText('Waiting for the mixer at localhost:1')).toBeVisible();

  await page.getByLabel('Mixer address').fill(`http://localhost:${mixerPort}/mixer.html`);
  await page.getByRole('button', { name: 'Connect' }).tap();
  await expect(page.getByRole('alert')).toBeHidden();
  await page.reload();
  await expect(page.getByRole('alert')).toBeHidden();
});

test('mixers of former connections get a name, and can be picked again', async ({ page, mixerPort }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'System' }).tap();
  await page.getByRole('button', { name: 'Settings' }).tap();
  const list = page.getByRole('group', { name: 'Known mixers' });
  const actions = page.getByRole('group', { name: 'Mixer actions' });
  await list.getByRole('button', { name: `localhost:${mixerPort}` }).tap();
  // not for the mixer that is in use
  await expect(actions.getByRole('button', { name: 'Connect' })).toBeDisabled();
  await expect(actions.getByRole('button', { name: 'Delete' })).toBeDisabled();
  await actions.getByRole('button', { name: 'Name' }).tap();
  await page.getByRole('dialog').getByRole('textbox').fill('Church');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).tap();
  await expect(list.getByRole('button', { name: `Church localhost:${mixerPort}` })).toBeVisible();

  // a mixer that does not answer was never connected, so it is not in the list
  await page.getByLabel('Mixer address').fill('localhost:1');
  await page.getByRole('button', { name: 'Connect' }).last().tap();
  await expect(page.getByText('Waiting for the mixer at localhost:1')).toBeVisible();
  await page.getByRole('button', { name: 'Known mixers' }).tap();
  await expect(list.getByRole('button')).toHaveCount(1);
  await list.getByRole('button', { name: 'Church' }).tap();
  await expect(page.getByLabel('Mixer address')).toHaveValue(`localhost:${mixerPort}`);
  await page.getByRole('button', { name: 'Connect' }).tap();
  await expect(page.getByRole('alert')).toBeHidden();
});

test('all windows change to the other mixer', async ({ page, context, mixerPort }) => {
  // a second name for the same mock
  const other = `127.0.0.1:${mixerPort}`;
  await page.goto('/');
  await expect(page.getByRole('alert')).toBeHidden();
  await page.evaluate(address => localStorage.setItem('clui.mixers', JSON.stringify([{ address, name: 'Stage' }])), other);
  const second = await context.newPage();
  await second.goto('/');
  await expect(second.getByRole('alert')).toBeHidden();

  await page.getByRole('button', { name: 'System' }).tap();
  await page.getByRole('button', { name: 'Settings' }).tap();
  await page.getByRole('group', { name: 'Known mixers' }).getByRole('button', { name: 'Stage' }).tap();
  await page.getByRole('group', { name: 'Mixer actions' }).getByRole('button', { name: 'Connect' }).tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Connect' }).tap();
  for (const window of [page, second]) {
    // unlike evaluate(), this continues after the reload
    await window.waitForFunction(address => globalThis.window.mixer?.options.targetIP === address, other);
    await expect(window.getByRole('alert')).toBeHidden();
  }
});
