import { MOCK_PORT } from '../playwright.config';
import { startMockMixer } from '../tools/mock-mixer/server.mjs';
import { expect, test } from './fixtures';

test('locks the controls when nothing arrives any more, and does not send old moves later', async ({ page, mixer, touch }) => {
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
  const restarted = await startMockMixer(MOCK_PORT);
  try {
    restarted.state['i.0.mix'] = 0.25;
    await expect(page.getByText('Connection lost')).toBeHidden({ timeout: 10_000 });
    await expect(fader).toHaveAttribute('aria-valuenow', '25');
    expect(restarted.messages).toEqual([]);
  } finally {
    await restarted.stop();
  }
});

test('mixer address can be changed and is stored in the browser', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.length) localStorage.setItem('clui.mixerAddress', 'localhost:1'); });
  await page.goto('/');
  await expect(page.getByText('Waiting for the mixer at localhost:1')).toBeVisible();

  await page.getByLabel('Mixer address').fill(`localhost:${MOCK_PORT}`);
  await page.getByRole('button', { name: 'Connect' }).click();
  await expect(page.getByRole('alert')).toBeHidden();
  await page.reload();
  await expect(page.getByRole('alert')).toBeHidden();
});
