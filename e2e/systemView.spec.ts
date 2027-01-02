import { readFile } from 'node:fs/promises';
import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const action = (page: Page, group: string, name: string) => page.getByRole('group', { name: `${group} actions` }).getByRole('button', { name, exact: true });

async function openPage(page: Page, name: string) {
  await page.goto('/?view=system');
  await page.getByRole('navigation').getByRole('button', { name }).tap();
}

test('scenario: load old, change, save as new, load old, load new', async ({ page, mixer }) => {
  // without the values that the app and the mixer change on their own
  const getMix = () => JSON.stringify(Object.entries(mixer.state).filter(([path]) => !path.startsWith('var.')).sort());
  const load = async (name: string) => {
    await button(page, name).tap();
    await action(page, 'Snapshot', 'Load').tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Load' }).tap();
    await expect.poll(() => mixer.state['var.currentSnapshot']).toBe(name);
  };
  await openPage(page, 'Shows');
  await load('Base');
  const old = getMix();

  await button(page, 'Faders').tap();
  const strip = page.locator('[data-channel="i.0"]');
  await strip.getByRole('slider', { name: 'Fader' }).press('ArrowUp');
  await strip.getByRole('button', { name: 'ON' }).tap();
  await expect.poll(() => mixer.state['i.0.mute']).toBe(1);
  const changed = getMix();
  expect(changed).not.toBe(old);

  await button(page, 'System').tap();
  await button(page, 'Shows').tap();
  await action(page, 'Snapshot', 'Save as').tap();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('Base');
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  await dialog.getByRole('textbox').fill('New');
  await dialog.getByRole('button', { name: 'Save' }).tap();
  await expect(page.getByRole('group', { name: 'Snapshots of CLUI' }).getByRole('button', { name: 'New' })).toBeVisible();

  await load('Base');
  expect(getMix()).toBe(old);
  // the show list also has a button "New"
  await page.getByRole('group', { name: 'Snapshots of CLUI' }).getByRole('button', { name: 'New' }).tap();
  await action(page, 'Snapshot', 'Load').tap();
  await dialog.getByRole('button', { name: 'Load' }).tap();
  await expect.poll(getMix).toBe(changed);
});

test('replace, rename and delete ask first, snapshots of the mixer are protected', async ({ page, mixer }) => {
  await openPage(page, 'Shows');
  const sent = () => mixer.messages.filter(message => !message.startsWith('SET'));
  await action(page, 'Snapshot', 'Save').tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).tap();
  expect(sent()).toEqual([]);

  await action(page, 'Snapshot', 'Rename').tap();
  await page.getByRole('dialog').getByRole('textbox').fill('Main^mix');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).tap();
  await expect.poll(sent).toEqual(['RENAMESNAPSHOT^CLUI^Base^CLUI^Main_mix']);
  await expect.poll(() => mixer.state['var.currentSnapshot']).toBe('Main_mix');

  await button(page, 'Default').tap();
  await button(page, '* Init *').tap();
  await expect(action(page, 'Snapshot', 'Load')).toBeEnabled();
  for (const name of ['Save', 'Rename', 'Delete']) await expect(action(page, 'Snapshot', name)).toBeDisabled();
  await action(page, 'Show', 'Delete').tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).tap();
  await expect(button(page, 'Default')).toHaveCount(0);
});

test('mute group members are saved with the show', async ({ page, mixer }) => {
  Object.assign(mixer.state, { 'i.0.mgmask': 2, 'var.unsaved.mutegroups': 1 });
  await openPage(page, 'Shows');
  await expect(button(page, 'Save mute groups')).toHaveClass(/lit/);
  await button(page, 'Save mute groups').tap();
  await expect.poll(() => mixer.messages).toContain('SAVESHOW^CLUI');
  await expect(button(page, 'Save mute groups')).not.toHaveClass(/lit/);
});

test('patch is locked first and can be undone', async ({ page, mixer }) => {
  await openPage(page, 'Patch');
  const cell = button(page, 'CH 1 from 5');
  await expect(cell).toBeDisabled();
  await button(page, 'Edit').tap();
  await cell.tap();
  await expect.poll(() => mixer.state['i.0.src']).toBe('hw.4');
  await cell.tap();
  await expect.poll(() => mixer.state['i.0.src']).toBe('none');
  for (let i = 0; i < 2; i++) await button(page, 'Undo').tap();
  await expect.poll(() => mixer.state['i.0.src']).toBe('hw.0');

  await button(page, 'Outputs').tap();
  await button(page, 'AUX out 1 from Main L').tap();
  await expect.poll(() => mixer.state['hwoutaux.0.src']).toBe('m.0');

  mixer.set('var.mtk.rec.currentState', 1);
  await expect(button(page, 'AUX out 1 from Main L')).toBeDisabled();
});

test('names: enter goes to the next channel', async ({ page, mixer }) => {
  await openPage(page, 'Names');
  await page.getByLabel('Name of CH 1', { exact: true }).tap();
  for (const name of ['Kick', 'Snare']) {
    await page.keyboard.type(name);
    await page.keyboard.press('Enter');
  }
  await expect.poll(() => [mixer.state['i.0.name'], mixer.state['i.1.name']]).toEqual(['Kick', 'Snare']);
});

test('names: the sub groups and the DCAs have their own line', async ({ page }) => {
  await openPage(page, 'Names');
  const group = page.getByRole('group', { name: 'Sub groups and DCAs' });
  const boxes = await Promise.all((await group.getByRole('textbox').all()).map(field => field.boundingBox()));
  const [subs, dcas] = [boxes.slice(0, 6), boxes.slice(6)];
  expect(new Set(subs.map(box => box!.y)).size).toBe(1);
  expect(new Set(dcas.map(box => box!.y)).size).toBe(1);
  expect(dcas[0]!.y).toBeGreaterThan(subs[0]!.y);
  expect(dcas.map(box => box!.x)).toEqual(subs.map(box => box!.x));
});

test('player and recorder', async ({ page, mixer }) => {
  await openPage(page, 'Recorder');
  const stereo = page.getByRole('region', { name: 'Stereo player and recorder' });
  await stereo.getByRole('button', { name: 'Jingles' }).tap();
  await stereo.getByRole('button', { name: 'Start.wav' }).tap();
  await stereo.getByRole('button', { name: 'Play', exact: true }).tap();
  await expect(stereo.getByRole('button', { name: 'Play', exact: true })).toHaveClass(/lit/);
  await expect(stereo.getByText('03:05')).toBeVisible();
  await stereo.getByRole('button', { name: 'Record stereo' }).tap();
  await expect.poll(() => mixer.state['var.isRecording']).toBe(1);

  const multitrack = page.getByRole('region', { name: 'Multitrack recorder' });
  await multitrack.getByRole('button', { name: 'Record CH 2', exact: true }).tap();
  await expect.poll(() => mixer.state['i.1.mtkrec']).toBe(1);
  await multitrack.getByRole('button', { name: 'Record multitrack' }).tap();
  await expect(multitrack.getByText('Recording')).toBeVisible();
  mixer.set('var.mtk.rec.time', 22);
  await expect(multitrack.getByText('Recording 00:22')).toBeVisible();
  await expect(multitrack.getByRole('button', { name: 'Play', exact: true })).toBeDisabled();
});

test('layouts: save, load, export and import', async ({ page }) => {
  await page.goto('/');
  const setBankName = async (name: string) => {
    await button(page, 'Setup').tap();
    await button(page, 'Rename').first().tap();
    await page.getByRole('textbox', { name: 'Bank name' }).fill(name);
    await button(page, 'Save').tap();
    await button(page, 'Setup').tap();
  };
  await setBankName('Band');
  await button(page, 'System').tap();
  await button(page, 'Settings').tap();
  await action(page, 'Layout', 'Save as').tap();
  await page.getByRole('dialog').getByRole('textbox').fill('Sunday');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).tap();
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Export file').tap()]);
  const file = await readFile(await download.path());

  await button(page, 'Faders').tap();
  await setBankName('Other');
  await button(page, 'System').tap();
  await button(page, 'Settings').tap();
  await button(page, 'Sunday').tap();
  await action(page, 'Layout', 'Load').tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Load' }).tap();
  await button(page, 'Faders').tap();
  await expect(button(page, 'Bank 1').first()).toHaveText('Band');

  await setBankName('Other');
  await button(page, 'System').tap();
  await button(page, 'Settings').tap();
  const input = page.locator('input[type=file]');
  await input.setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByText('wrong.json is not a layout of this app')).toBeVisible();
  await input.setInputFiles({ name: 'layout.json', mimeType: 'application/json', buffer: file });
  await expect(page.getByText('Loaded layout.json')).toBeVisible();
  await button(page, 'Faders').tap();
  await expect(button(page, 'Bank 1').first()).toHaveText('Band');
});

test('lock blocks the touch screens of all linked windows', async ({ page, context, mixer, touch }) => {
  mixer.state['i.0.mix'] = 0.5;
  await page.goto('/?link=test');
  const second = await context.newPage();
  await second.goto('/?view=channel&link=test');
  await button(page, 'Lock all windows').tap();
  const unlock = (window: Page) => button(window, 'Unlock, hold');
  await expect(unlock(second)).toBeVisible();

  await page.bringToFront();
  await touch.down(page.locator('[data-channel="i.0"]').getByRole('slider', { name: 'Fader' }));
  await touch.move({ x: 0, y: 80 });
  await touch.up();
  await unlock(page).tap();
  await expect(unlock(page)).toBeVisible();
  expect(mixer.messages).toEqual([]);

  await unlock(page).click({ delay: 1000 });
  for (const window of [page, second]) await expect(unlock(window)).toHaveCount(0);
});
