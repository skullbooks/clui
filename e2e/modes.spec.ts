import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const strip = (page: Page, id: string) => page.locator(`[data-channel="${id}"]`);
const key = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('scenario: monitor mix with sends on fader', async ({ page, mixer, touch }) => {
  Object.assign(mixer.state, { 'a.2.name': 'Wedge', 'i.0.mix': 0.6, 'i.0.aux.2.value': 0.3, 'i.0.aux.2.mute': 0, 'i.1.aux.2.value': 0.3, 'a.2.mix': 0.5, 'm.mix': 0.7 });
  await page.goto('/');
  const top = async () => (await strip(page, 'i.0').getByRole('button', { name: 'SEL' }).boundingBox())?.y;
  const before = await top();
  const fader = strip(page, 'i.0').getByRole('slider', { name: 'Fader' });
  // can always be switched on, but the faders keep their function until a mix is selected
  await strip(page, 'i.0').getByRole('button', { name: 'SEL' }).tap();
  await key(page, 'Sends on fader').tap();
  await expect(key(page, 'Sends on fader')).toHaveClass(/lit/);
  await expect(fader).toHaveAttribute('aria-valuenow', '60');
  // a selected mix alone changes nothing either
  await key(page, 'Sends on fader').tap();
  await strip(page, 'a.2').getByRole('button', { name: 'SEL' }).tap();
  await expect(fader).toHaveAttribute('aria-valuenow', '60');
  await key(page, 'Sends on fader').tap();

  const sends = ['i.0', 'i.1'].map(id => strip(page, id).getByRole('slider', { name: 'Send' }));
  await expect(sends[0]).toHaveAttribute('aria-valuenow', '30');
  expect(await top()).toBe(before);
  await touch.down(...sends);
  await touch.move({ x: 0, y: -100 }, { x: 0, y: 50 });
  await touch.up();
  await expect.poll(() => Number(mixer.state['i.1.aux.2.value'])).toBeLessThan(0.28);
  expect(Number(mixer.state['i.0.aux.2.value'])).toBeGreaterThan(0.35);

  await strip(page, 'i.0').getByRole('button', { name: 'ON' }).tap();
  await expect.poll(() => mixer.state['i.0.aux.2.mute']).toBe(1);

  // the output of the mix is on the master fader, and also on its own one
  await expect(strip(page, 'm')).toHaveCount(0);
  const master = strip(page, 'a.2').last().getByRole('slider', { name: 'Fader' });
  await touch.down(master);
  await touch.move({ x: 0, y: -60 });
  await touch.up();
  await expect.poll(() => Number(mixer.state['a.2.mix'])).toBeGreaterThan(0.52);

  // with a selected channel the main mix is back and did not change, the key stays on for the next mix
  await strip(page, 'i.0').getByRole('button', { name: 'SEL' }).tap();
  await expect(key(page, 'Sends on fader')).toHaveClass(/lit/);
  await expect(strip(page, 'm')).toHaveCount(1);
  await expect(strip(page, 'i.0').getByRole('slider', { name: 'Fader' })).toHaveAttribute('aria-valuenow', '60');
  expect([mixer.state['i.0.mix'], mixer.state['m.mix']]).toEqual([0.6, 0.7]);
  expect(mixer.state['i.0.mute']).toBe(0);
});

test('sends on fader with a sub group or DCA shows its members', async ({ page, mixer, touch }) => {
  Object.assign(mixer.state, { 'i.0.subgroup': 1, 'i.1.subgroup': -1, 'i.1.vca': 0, 'i.0.vca': -1, 'i.0.mix': 0.5 });
  await page.goto('/');
  await key(page, 'Sends on fader').tap();
  await page.getByRole('button', { name: 'Bank 3' }).last().tap();
  await strip(page, 's.1').getByRole('button', { name: 'SEL' }).tap();
  await expect(strip(page, 'i.0')).toHaveClass(/on-mix/);
  await expect(strip(page, 'i.1')).toHaveClass(/not-in-mix/);
  // the output of the group is on the master fader
  await expect(strip(page, 's.1')).toHaveCount(2);

  // there is no send level, so it is the fader of the channel
  await touch.down(strip(page, 'i.0').getByRole('slider', { name: 'Fader' }));
  await touch.move({ x: 0, y: 60 });
  await touch.up();
  await expect.poll(() => Number(mixer.state['i.0.mix'])).toBeLessThan(0.5);

  await page.getByRole('button', { name: 'Bank 4' }).last().tap();
  await strip(page, 'v.0').getByRole('button', { name: 'SEL' }).tap();
  await expect(strip(page, 'i.0')).toHaveClass(/not-in-mix/);
  await expect(strip(page, 'i.1')).toHaveClass(/on-mix/);
});

test('a held fader does not change the send when the mode changes', async ({ page, mixer, touch }) => {
  Object.assign(mixer.state, { 'i.0.mix': 0.8, 'i.0.fx.0.value': 0.1 });
  await page.addInitScript(() => localStorage.setItem('clui.layout', JSON.stringify({ userKeys: [{ type: 'sends', mix: 'f.0' }] })));
  await page.goto('/');
  await touch.down(strip(page, 'i.0').getByRole('slider', { name: 'Fader' }));
  // `touch` can only lift all fingers together
  await page.getByRole('button', { name: 'Sends on fader FX 1' }).dispatchEvent('click', { detail: 0 });
  await expect(strip(page, 'i.0').getByRole('slider', { name: 'Send' })).toBeVisible();
  await touch.move({ x: 0, y: 50 });
  await touch.up();
  expect(mixer.state['i.0.fx.0.value']).toBe(0.1);
});

test('scenario: edit the members of a DCA', async ({ page, mixer }) => {
  Object.assign(mixer.state, { 'v.1.name': 'Drums', 'i.0.vca': -1, 'i.1.vca': 1, 'i.2.vca': 3 });
  await page.goto('/');
  await key(page, 'Assign groups').tap();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'DCA 1' }).tap();
  await dialog.getByRole('button', { name: 'Back' }).tap();
  await dialog.getByRole('button', { name: 'DCA 2' }).tap();
  await expect(page.getByRole('dialog', { name: 'DCA 2: Drums' })).toBeVisible();

  const channel = (name: string) => dialog.getByRole('button', { name, exact: true });
  await expect(channel('CH 2')).toHaveClass(/lit/);
  await expect(channel('CH 3')).not.toHaveClass(/lit/);
  await expect(channel('CH 3')).toContainText('in DCA 4');
  // sub groups and the master cannot be in a DCA
  for (const name of ['SUB 1', 'MASTER']) await expect(channel(name)).toHaveCount(0);
  for (const name of ['CH 1', 'CH 2', 'CH 3']) await channel(name).tap();
  await expect.poll(() => [0, 1, 2].map(i => mixer.state[`i.${i}.vca`])).toEqual([1, -1, 1]);
  await dialog.getByRole('button', { name: 'Done' }).tap();
  await expect(dialog).toHaveCount(0);
});

test('assign channels to a sub group', async ({ page, mixer }) => {
  Object.assign(mixer.state, { 's.0.name': 'Brass', 'i.0.subgroup': -1, 'i.1.subgroup': 0, 'i.2.subgroup': 4 });
  await page.goto('/');
  await key(page, 'Assign groups').tap();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Sub group 1' }).tap();
  await expect(page.getByRole('dialog', { name: 'Sub group 1: Brass' })).toBeVisible();
  const channel = (name: string) => dialog.getByRole('button', { name, exact: true });
  await expect(channel('CH 2')).toHaveClass(/lit/);
  await expect(channel('CH 3')).toContainText('in SUB 5');
  for (const name of ['AUX 1', 'SUB 2', 'DCA 1']) await expect(channel(name)).toHaveCount(0);
  for (const name of ['CH 1', 'CH 2', 'CH 3']) await channel(name).tap();
  await expect.poll(() => [0, 1, 2].map(i => mixer.state[`i.${i}.subgroup`])).toEqual([0, -1, 0]);
});

test('scenario: edit a mute group and mute it', async ({ page, mixer }) => {
  Object.assign(mixer.state, { mgmask: 0, 'i.0.mgmask': 1, 'i.4.mgmask': 0, 'mg.2.name': 'Choir' });
  await page.goto('/');
  await key(page, 'Assign groups').tap();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Mute group 3' }).tap();
  for (const name of ['CH 1', 'CH 5', 'DCA 1']) await dialog.getByRole('button', { name, exact: true }).tap();
  await expect.poll(() => ['i.0', 'i.4', 'v.0'].map(id => mixer.state[`${id}.mgmask`])).toEqual([5, 4, 4]);
  expect(mixer.state['var.unsaved.mutegroups']).toBe(1);
  expect(mixer.state.mgmask).toBe(0);
  await dialog.getByRole('button', { name: 'Done' }).tap();

  await page.getByRole('button', { name: 'Mute group Choir' }).tap();
  for (const id of ['i.0', 'i.4']) await expect(strip(page, id).getByRole('button', { name: 'ON' })).toHaveClass(/blink/);
  await expect(strip(page, 'i.1').getByRole('button', { name: 'ON' })).not.toHaveClass(/lit/);
});

test('layers: put a channel on a fader and name the bank, also in the other window', async ({ page, context }) => {
  await page.goto('/');
  const second = await context.newPage();
  await second.goto('/');
  await expect(strip(second, 'i.0')).toBeVisible();

  await key(page, 'Setup').tap();
  await page.getByRole('button', { name: 'Set up fader 1', exact: true }).first().tap();
  await page.getByRole('dialog').getByRole('button', { name: 'DCA 3' }).tap();
  await page.getByRole('button', { name: 'Set up fader 2', exact: true }).first().tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Empty' }).tap();
  await page.getByRole('button', { name: 'Rename' }).first().tap();
  await page.getByRole('textbox', { name: 'Bank name' }).fill('Band');
  await page.getByRole('button', { name: 'Save' }).tap();
  await key(page, 'Setup').tap();

  for (const window of [page, second]) {
    await expect(strip(window, 'v.2')).toBeVisible();
    await expect(strip(window, 'i.0')).toHaveCount(0);
    await expect(strip(window, 'i.1')).toHaveCount(0);
    await expect(window.getByRole('button', { name: 'Bank 1' }).first()).toHaveText('Band');
  }
  await page.reload();
  await expect(strip(page, 'v.2')).toBeVisible();
});

test('user keys: tap tempo, sends and snapshot', async ({ page, mixer }) => {
  await page.goto('/');
  await key(page, 'Setup').tap();
  const setUp = async (number: number, name: string) => {
    await page.getByRole('button', { name: `Set up key ${number}` }).tap();
    await page.getByRole('dialog').getByRole('button', { name, exact: true }).tap();
  };
  await setUp(1, 'Tap all delays');
  await setUp(2, 'AUX 8');
  await setUp(3, 'Base');
  await key(page, 'Setup').tap();

  // f.2 is the only delay
  const tap = page.getByRole('button', { name: 'Tap tempo all delays' }).first();
  const times: number[] = [];
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(250);
    await tap.tap();
    times.push(performance.now());
  }
  const expected = 60_000 * 4 / (times[4] - times[0]);
  await expect.poll(() => Math.abs(Number(mixer.state['f.2.bpm']) / expected - 1)).toBeLessThan(0.1);
  expect(mixer.state['f.2.bpm']).not.toBe(120);
  expect(mixer.state['f.0.bpm']).toBe(120);

  const sends = page.getByRole('button', { name: 'Sends on fader AUX 8' });
  await sends.tap();
  await expect(strip(page, 'i.0').getByRole('slider', { name: 'Send' })).toBeVisible();
  await sends.tap();
  await expect(strip(page, 'i.0').getByRole('slider', { name: 'Fader' })).toBeVisible();

  // a short tap must not load anything
  const snapshot = page.getByRole('button', { name: 'Load snapshot Base, hold' });
  await snapshot.tap();
  expect(mixer.messages.filter(message => message.startsWith('LOADSNAPSHOT'))).toEqual([]);
  await snapshot.click({ delay: 1000 });
  await expect.poll(() => mixer.messages.filter(message => message.startsWith('LOADSNAPSHOT'))).toHaveLength(1);
});

test('a user bank on the left switches the bank on the right, also after changing the view', async ({ page }) => {
  await page.goto('/');
  const bank = (side: 'left' | 'right', number: number) => {
    const banks = page.getByRole('button', { name: `Bank ${number}`, exact: true });
    return side === 'left' ? banks.first() : banks.last();
  };
  await key(page, 'Setup').tap();
  await expect(key(page, 'Bank on the right')).toHaveCount(0);
  await bank('left', 5).tap();
  const before = await bank('left', 5).boundingBox();
  await key(page, 'Bank on the right').tap();
  await page.getByRole('dialog').getByRole('button', { name: 'DCA' }).tap();
  await expect(bank('left', 5)).toHaveText('User 1+ DCA');
  expect(await bank('left', 5).boundingBox()).toEqual(before);
  await key(page, 'Setup').tap();

  await expect(strip(page, 'a.0')).toBeVisible();
  await bank('left', 5).tap();
  await expect(strip(page, 'v.0')).toBeVisible();
  // the right side can still be changed alone, and the other banks on the left leave it as it is
  await bank('right', 3).tap();
  await bank('left', 2).tap();
  await expect(strip(page, 'i.8')).toBeVisible();
  await expect(strip(page, 's.0')).toBeVisible();

  await key(page, 'Channel').tap();
  await key(page, 'Faders').tap();
  await expect(strip(page, 'i.8')).toBeVisible();
  await expect(strip(page, 's.0')).toBeVisible();
});

test('each view has its own part of the sidebar, and its own user keys', async ({ page }) => {
  await page.goto('/');
  const [mode, keys] = ['Mode', 'User keys'].map(name => page.getByRole('group', { name, exact: true }));
  await expect(mode).toBeVisible();
  await expect(keys.getByRole('button', { name: 'Mute group Mute 5' })).toBeVisible();

  await key(page, 'System').tap();
  await expect(mode).toHaveCount(0);
  await expect(keys).toHaveCount(0);
  await key(page, 'Settings').tap();
  await page.getByRole('group', { name: 'User keys of the channel view' }).getByRole('button', { name: 'Set up key 1' }).tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Mute 5' }).tap();

  await key(page, 'Channel').tap();
  await expect(mode).toHaveCount(0);
  await expect(keys.getByRole('button', { name: 'Mute group Mute 5' })).toBeVisible();
  // jumps to the settings of the effect
  await keys.getByRole('button', { name: 'Open FX 4' }).tap();
  await expect(page.locator('.channel-steps strong')).toHaveText('FX 4');
  await expect(page.getByRole('region', { name: 'Effect' })).toBeVisible();

  await key(page, 'Faders').tap();
  await expect(keys.getByRole('button', { name: 'Mute group Mute 1' })).toBeVisible();
  await expect(keys.getByRole('button', { name: 'Open FX 4' })).toHaveCount(0);
});

test('Setup also changes the user keys of the channel view, in all windows', async ({ page, context }) => {
  await page.goto('/?link=setup');
  const second = await context.newPage();
  await second.goto('/?view=channel&link=setup');
  const keys = second.getByRole('group', { name: 'User keys' });
  await expect(keys.getByRole('button', { name: 'Open FX 1' })).toBeVisible();

  await key(page, 'Setup').tap();
  await keys.getByRole('button', { name: 'Set up key 1' }).tap();
  await second.getByRole('dialog').getByRole('button', { name: 'Mute 5' }).tap();
  await key(page, 'Setup').tap();
  await expect(keys.getByRole('button', { name: 'Mute group Mute 5' })).toBeVisible();
  // the keys of the fader view stay as they are
  await expect(page.getByRole('group', { name: 'User keys' }).getByRole('button', { name: 'Mute group Mute 1' })).toBeVisible();
});

test('the key of the selected FX goes back to the last channel, also when it was selected in another window', async ({ page, context }) => {
  await page.goto('/?link=fx');
  await strip(page, 'i.2').getByRole('button', { name: 'SEL' }).tap();
  // opened later, so it has to ask for the state
  const second = await context.newPage();
  await second.goto('/?view=channel&link=fx');
  const shown = second.locator('.channel-steps strong');
  await expect(shown).toHaveText('CH 3');
  await key(second, 'Open FX 1').tap();
  await key(second, 'Open FX 2').tap();
  await expect(shown).toHaveText('FX 2');
  await key(second, 'Open FX 2').tap();
  await expect(shown).toHaveText('CH 3');
  await expect(strip(page, 'i.2').getByRole('button', { name: 'SEL' })).toHaveAttribute('aria-pressed', 'true');

  // FX selected with SEL in the first window
  await strip(page, 'i.5').getByRole('button', { name: 'SEL' }).tap();
  await page.getByRole('button', { name: 'Bank 2', exact: true }).last().tap();
  await strip(page, 'f.3').getByRole('button', { name: 'SEL' }).tap();
  await expect(key(second, 'Open FX 4')).toHaveClass(/lit/);
  await key(second, 'Open FX 4').tap();
  await expect(shown).toHaveText('CH 6');
});
