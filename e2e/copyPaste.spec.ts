import { expect, test } from './fixtures';

test('scenario: copy the EQ of one tom to the next, and undo it', async ({ page, mixer, context }) => {
  Object.assign(mixer.state, {
    'i.0.name': 'Tom 1', 'i.1.name': 'Tom 2', 'i.0.eq.b2.gain': 0.8, 'i.1.eq.b2.gain': 0.4, 'i.0.gate.thresh': 0.7, 'i.0.aux.1.value': 0.6, 'i.0.mix': 0.9, 'i.1.mix': 0.2,
  });
  const read = () => ['eq.b2.gain', 'gate.thresh', 'aux.1.value', 'mix'].map(value => mixer.state[`i.1.${value}`]);
  const before = read();
  await page.goto('/?link=copy');
  const channels = await context.newPage();
  await channels.goto('/?view=channel&link=copy');
  const key = (name: string) => channels.getByRole('button', { name, exact: true });
  const select = (id: string) => page.locator(`[data-channel="${id}"]`).getByRole('button', { name: 'SEL' }).tap();
  await expect(key('Copy channel')).toBeDisabled();

  await select('i.0');
  await key('Copy channel').tap();
  await expect(key('Paste channel')).toContainText('CH 1');
  await select('i.1');
  await key('Paste channel').tap();
  const dialog = channels.getByRole('dialog', { name: 'Paste' });
  await expect(dialog.locator('.channel-transfer')).toHaveText('CH 1Tom 1→CH 2Tom 2');
  const part = (name: string) => dialog.getByRole('button', { name, exact: true });
  for (const name of ['EQ', 'Gate', 'Compressor']) await expect(part(name)).toHaveClass(/lit/);
  for (const name of ['De-esser', 'AUX sends', 'FX sends']) await expect(part(name)).not.toHaveClass(/lit/);
  await part('Gate').tap();
  await dialog.getByRole('button', { name: 'Overwrite in CH 2' }).tap();
  await expect(dialog).toHaveCount(0);
  await expect.poll(read).toEqual([0.8, before[1], before[2], 0.2]);

  await key('Paste channel').tap();
  await dialog.getByRole('button', { name: 'Undo paste to CH 2' }).tap();
  await expect.poll(read).toEqual(before);
  await key('Paste channel').tap();
  await expect(dialog.getByRole('button', { name: /Undo/ })).toHaveCount(0);

  // another channel must not get the settings by accident
  await select('i.2');
  await expect(dialog).toHaveCount(0);
  // an AUX has a graphic EQ and no sends
  await select('a.0');
  await key('Paste channel').tap();
  await expect(part('Gate')).toBeVisible();
  for (const name of ['EQ', 'De-esser', 'AUX sends']) await expect(part(name)).toHaveCount(0);
});

test('de-esser, only on inputs', async ({ page, mixer }) => {
  await page.goto('/');
  const open = async (id: string) => {
    await page.getByRole('button', { name: 'Faders', exact: true }).tap();
    await page.locator(`[data-channel="${id}"]`).getByRole('button', { name: 'SEL' }).tap();
    await page.getByRole('button', { name: 'Channel', exact: true }).tap();
  };
  await open('i.0');
  const deEsser = page.getByRole('group', { name: 'De-esser' });
  await expect(deEsser.getByRole('slider', { name: 'De-esser Frequency' })).toHaveAttribute('aria-valuetext', /9\.50 k/);
  await deEsser.getByRole('button', { name: 'De-esser ON' }).tap();
  await deEsser.getByRole('slider', { name: 'De-esser Ratio' }).press('ArrowUp');
  await expect.poll(() => mixer.state['i.0.deesser.enabled']).toBe(1);
  // turning right makes it stronger
  await expect.poll(() => Number(mixer.state['i.0.deesser.ratio'])).toBeLessThan(0.4);
  await open('a.0');
  await expect(deEsser).toHaveCount(0);
});
