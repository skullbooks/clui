import { expect, test } from './fixtures';

test('shows values from the mixer and follows changes', async ({ page, mixer }) => {
  await page.goto('/');
  const strip = page.locator('[data-channel="i.0"]');
  await expect(strip.getByText('-∞ dB')).toBeVisible();

  mixer.set('i.0.name', 'Kick');
  mixer.set('i.0.mix', 0.7647058824);

  await expect(strip.getByText('Kick')).toBeVisible();
  await expect(strip.getByText('0 dB', { exact: true })).toBeVisible();
});

test('can mute while a fader is moved', async ({ page, mixer, touch }) => {
  await page.goto('/');
  const fader = page.locator('[data-channel="a.0"]').getByRole('slider', { name: 'Fader' });
  await expect(fader).toHaveAttribute('aria-valuetext', '0 dB');

  await touch.down(fader, page.locator('[data-channel="i.0"]').getByRole('button', { name: 'ON' }));
  await touch.move({ x: 0, y: 200 });
  await touch.up();

  await expect.poll(() => mixer.state['i.0.mute']).toBe(1);
  expect(mixer.messages.filter(message => message.includes('i.0.mute'))).toHaveLength(1);
  expect(mixer.state['a.0.mix']).toBeLessThan(0.6);
});

test('the menu of the browser only opens on the logo', async ({ page }) => {
  await page.goto('/');
  const opens = (selector: string) => page.locator(selector).first().evaluate(element =>
    element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
  await page.locator('[data-channel="i.0"]').getByRole('button', { name: 'SEL' }).tap();
  for (const selector of ['.fader-cap', '.button', '.sidebar', 'body']) expect(await opens(selector), selector).toBe(false);
  expect(await opens('.logo')).toBe(true);
  expect(await opens('.logo img')).toBe(true);
  // dialogs are outside of the app element
  await page.getByRole('button', { name: 'Assign groups' }).tap();
  expect(await opens('.dialog')).toBe(false);
});

test('works in a folder of a web server, with the logo', async ({ page, baseURL }) => {
  const folder = `${baseURL}/some/folder/`;
  // the same files, as if they were in a folder. Everything outside of it is missing.
  await page.route(`${baseURL}/**`, async (route, request) => {
    if (!request.url().startsWith(folder)) return route.fulfill({ status: 404 });
    return route.fulfill({ response: await route.fetch({ url: request.url().replace(folder, `${baseURL}/`) }) });
  });
  await page.goto(folder);
  const logo = page.locator('.logo img');
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  // stays inside of the sidebar, beside the name
  const mainSidebar = page.locator('.sidebar', { has: logo });
  const [image, box, sidebar] = await Promise.all([logo, page.locator('.logo'), mainSidebar].map(element => element.boundingBox()));
  expect(image!.x).toBeGreaterThanOrEqual(sidebar!.x);
  expect(box!.height).toBeLessThan(24);
  expect(await mainSidebar.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0);
});
