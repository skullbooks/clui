import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const strip = (page: Page, id: string) => page.locator(`[data-channel="${id}"]`);
const key = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Select a channel in the fader view, and open it in the channel view */
async function open(page: Page, id: string) {
  await key(page, 'Faders').tap();
  await strip(page, id).first().getByRole('button', { name: 'SEL' }).tap();
  await key(page, 'Channel').tap();
}

test('scenario: stereo in-ear mix with linked inputs, then unlink', async ({ page, mixer }) => {
  Object.assign(mixer.state, {
    'i.2.name': 'Keys L', 'i.3.name': 'Keys R', 'i.2.mix': 0.6, 'i.3.mix': 0.2, 'i.3.src': 'hw.9', 'i.2.eq.b2.gain': 0.7, 'i.2.eq.prname': 'Piano',
    'a.2.name': 'Ear L', 'a.3.name': 'Ear R', 'i.0.aux.2.value': 0.4, 'i.0.aux.3.value': 0.1,
  });
  await page.goto('/');
  const getPosition = () => strip(page, 'i.3').getByRole('button', { name: 'SEL' }).boundingBox();
  const before = await getPosition();

  await open(page, 'i.2');
  await key(page, 'Stereo link').tap();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('CH 3Keys L→CH 4Keys ROverwritten in CH 4Fader, ON, EQ');
  await dialog.getByRole('button', { name: 'Cancel' }).tap();
  expect(mixer.state['i.3.stereoIndex']).toBe(-1);
  await key(page, 'Stereo link').tap();
  await dialog.getByRole('button', { name: 'Link CH 3 + CH 4' }).tap();
  await expect(key(page, 'Stereo link')).toHaveClass(/lit/);
  await expect.poll(() => ['i.2', 'i.3'].map(id => ['stereoIndex', 'mix', 'pan', 'aux.2.pan'].map(value => mixer.state[`${id}.${value}`]))).toEqual([[0, 0.6, 0, 0], [1, 0.6, 1, 1]]);
  expect(['name', 'src', 'eq.b2.gain', 'eq.prname'].map(value => mixer.state[`i.3.${value}`])).toEqual(['Keys R', 'hw.9', 0.7, 'Piano']);

  await open(page, 'a.2');
  await key(page, 'Stereo link').tap();
  await dialog.getByRole('button', { name: 'Link AUX 3 + AUX 4' }).tap();
  await expect.poll(() => mixer.state['i.0.aux.3.value']).toBe(0.4);

  // the left knob is the pan, the right one the level
  await open(page, 'i.0');
  await expect(page.getByRole('slider', { name: 'AUX 3 Send' })).toHaveCount(0);
  await page.getByRole('slider', { name: 'AUX 3 Pan' }).press('ArrowUp');
  await page.getByRole('slider', { name: 'AUX 4 Send' }).press('ArrowUp');
  await expect.poll(() => Number(mixer.state['i.0.aux.3.pan'])).toBeGreaterThan(0.5);
  expect(mixer.state['i.0.aux.2.pan']).toBe(mixer.state['i.0.aux.3.pan']);
  await expect.poll(() => Number(mixer.state['i.0.aux.2.value'])).toBeGreaterThan(0.4);
  expect(mixer.state['i.0.aux.2.value']).toBe(mixer.state['i.0.aux.3.value']);

  // the same with sends on fader
  await key(page, 'Faders').tap();
  expect(await getPosition()).toEqual(before);
  await expect(strip(page, 'i.2').getByRole('img', { name: 'linked' })).toBeVisible();
  await expect(strip(page, 'i.1').getByRole('img', { name: 'linked' })).toHaveCount(0);
  await key(page, 'Pan').tap();
  const mainPan = mixer.state['i.1.pan'];
  await strip(page, 'a.3').first().getByRole('button', { name: 'SEL' }).tap();
  await key(page, 'Sends on fader').tap();
  await strip(page, 'i.1').getByRole('slider', { name: 'Send pan' }).press('ArrowDown');
  await expect.poll(() => Number(mixer.state['i.1.aux.2.pan'])).toBeLessThan(0.5);
  expect(mixer.state['i.1.pan']).toBe(mainPan);
  // an AUX without link has no pan, so the knob stays the pan of the channel
  await strip(page, 'a.5').getByRole('button', { name: 'SEL' }).tap();
  await expect(strip(page, 'i.1').getByRole('slider', { name: 'Send pan' })).toHaveCount(0);
  await expect(strip(page, 'i.1').getByRole('slider', { name: 'Pan' })).toBeVisible();
  await key(page, 'Sends on fader').tap();

  // also from the right side
  await open(page, 'i.3');
  await key(page, 'Stereo link').tap();
  await dialog.getByRole('button', { name: 'Separate CH 3 + CH 4' }).tap();
  await expect(key(page, 'Stereo link')).not.toHaveClass(/lit/);
  await expect.poll(() => ['i.2', 'i.3'].map(id => ['stereoIndex', 'mix', 'pan', 'aux.2.pan'].map(value => mixer.state[`${id}.${value}`]))).toEqual([[-1, 0.6, 0, 0.5], [-1, 0.6, 1, 0.5]]);
});

test('explains why a channel cannot be linked', async ({ page, mixer }) => {
  Object.assign(mixer.state, { 'i.1.stereoIndex': 0, 'i.2.stereoIndex': 1 });
  await page.goto('/');
  await open(page, 'i.0');
  await key(page, 'Stereo link').tap();
  await expect(page.getByRole('dialog')).toContainText('already belongs to another stereo pair');
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).tap();

  await key(page, 'Faders').tap();
  await key(page, 'Bank 3').first().tap();
  await open(page, 'i.23');
  await key(page, 'Stereo link').tap();
  await expect(page.getByRole('dialog')).toContainText('CH 24 is the last one of its kind');
});
