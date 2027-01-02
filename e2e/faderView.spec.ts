import { expect, test } from './fixtures';

const UNITY = 0.7647058824;

test('scenario: move 8 faders at the same time', async ({ page, mixer, touch }) => {
  for (let i = 0; i < 8; i++) mixer.state[`i.${i}.mix`] = 0.5;
  await page.goto('/');
  const faders = Array.from({ length: 8 }, (_, i) => page.locator(`[data-channel="i.${i}"]`).getByRole('slider', { name: 'Fader' }));
  await expect(faders[7]).toHaveAttribute('aria-valuenow', '50');

  await touch.down(...faders);
  // every second fader goes up, the others down, each one by a different distance
  await touch.move(...faders.map((_, i) => ({ x: 0, y: (i % 2 ? 1 : -1) * (40 + 10 * i) })));
  await touch.up();

  const levels = () => faders.map((_, i) => Number(mixer.state[`i.${i}.mix`]));
  await expect.poll(() => levels()[7]).toBeLessThan(0.4);
  const distances = levels().map(level => level - 0.5);
  distances.forEach((distance, i) => expect(Math.sign(distance)).toBe(i % 2 ? -1 : 1));
  for (let i = 1; i < 8; i++) expect(Math.abs(distances[i])).toBeGreaterThan(Math.abs(distances[i - 1]));
});

test('scenario: edit in the second window while a fader is moved in the first', async ({ page, context, mixer, touch }) => {
  mixer.state['a.0.mix'] = UNITY;
  await page.goto('/?view=system');
  const [second] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Open channel window' }).click(),
  ]);
  await page.getByRole('button', { name: 'Faders' }).tap();

  await touch.down(page.locator('[data-channel="a.0"]').getByRole('slider', { name: 'Fader' }));
  await touch.move({ x: 0, y: 60 });
  await touch.down(page.locator('[data-channel="i.2"]').getByRole('button', { name: 'SEL' }));
  await touch.up();
  const gain = second.getByRole('slider', { name: 'Band 1 Gain' });
  await gain.press('ArrowUp');

  await expect.poll(() => mixer.messages.some(message => message.startsWith('SETD^i.2.eq.b1.gain^'))).toBe(true);
  expect(Number(mixer.state['a.0.mix'])).toBeLessThan(UNITY);
});

test('scenario: channel, mute group and VCA mute', async ({ page, mixer }) => {
  Object.assign(mixer.state, { mgmask: 0, 'mg.0.name': 'BAND', 'i.0.mgmask': 1, 'i.1.vca': 0, 'v.0.mgmask': 1 });
  await page.goto('/');
  const on = (id: string) => page.locator(`[data-channel="${id}"]`).getByRole('button', { name: 'ON' });
  const group = page.getByRole('button', { name: 'Mute group BAND' });

  await group.tap();
  for (const id of ['i.0', 'i.1']) await expect(on(id)).toHaveClass(/blink/);
  await expect(on('i.2')).not.toHaveClass(/lit/);
  await expect(on('i.2')).toHaveCSS('color', 'rgb(67, 160, 71)');
  await expect(on('i.2')).toHaveCSS('border-color', 'rgb(67, 160, 71)');

  // open one channel of the muted group
  await on('i.0').tap();
  await expect(on('i.0')).not.toHaveClass(/lit/);
  await expect.poll(() => mixer.state['i.0.forceunmute']).toBe(1);

  // the group is released, nothing is left over
  await group.tap();
  await expect.poll(() => [mixer.state.mgmask, mixer.state['i.0.forceunmute'], mixer.state['i.0.mute']]).toEqual([0, 0, 0]);
  await expect(on('i.1')).not.toHaveClass(/lit/);

  // own mute stays when the group is released
  await on('i.0').tap();
  await group.tap();
  await expect(on('i.0')).not.toHaveClass(/blink/);
  await group.tap();
  await expect(on('i.0')).toHaveClass(/lit/);
});

test('shows level, gain reduction and gate', async ({ page, mixer }) => {
  await page.goto('/');
  const meter = page.locator('[data-channel="i.0"]').getByRole('meter');
  await expect(meter).toHaveAttribute('aria-valuenow', '-80');

  mixer.setMeter('i.0', [180, 180, 120, 0, 0, 100]);
  await expect(meter).toHaveAttribute('aria-valuetext', '-40 dB, before the fader -20 dB');
  await expect(meter).toHaveClass(/gate-closed/);

  mixer.setMeter('i.0', [240, 240, 0, 0, 0, 247]);
  await expect(meter).toHaveClass(/peak/);
  await expect(meter).not.toHaveClass(/gate-closed/);
});

test('shows left and right of the master, sub groups and FX', async ({ page, mixer }) => {
  await page.goto('/');
  const meter = page.locator('[data-channel="m"]').getByRole('meter');
  mixer.setMeter('m.0', [240, 180, 0, 0, 247]);
  mixer.setMeter('m.1', [180, 120, 0, 0, 247]);
  await expect(meter).toHaveAttribute('aria-valuetext', 'left -20 dB, right -40 dB, before the fader left 0 dB, right -20 dB');
  const clips = await meter.locator('.meter-post').evaluateAll(bars => bars.map(bar => (bar as HTMLElement).style.clipPath));
  expect(clips.map(clip => Math.round(parseFloat(clip.slice(6))))).toEqual([33, 67]);
  await expect(page.locator('[data-channel="i.0"] .meter-post')).toHaveCount(1);
});

test('ON buttons blink together, also in another window', async ({ page, context, mixer }) => {
  Object.assign(mixer.state, { mgmask: 0, 'i.0.mgmask': 1, 'i.1.mgmask': 2, 'i.2.mgmask': 4 });
  await page.goto('/');
  // where each button is in its second, compared with the clock of the computer
  const getPhases = (window: typeof page) => window.evaluate(() => {
    const clock = Date.now() - performance.now();
    return [...document.querySelectorAll('.on-button.blink')].map(button => {
      const start = Number(button.getAnimations()[0].startTime);
      return (Math.round(start + clock) % 1000 + 1000) % 1000;
    });
  });
  // distance on a circle of one second
  const expectInSync = (phases: number[]) => {
    for (const phase of phases) expect(Math.min(phase, 1000 - phase), `${phases}`).toBeLessThan(20);
  };
  for (const mask of [1, 3, 7]) {
    mixer.set('mgmask', mask);
    await page.waitForTimeout(270);
  }
  await expect(page.locator('.on-button.blink')).toHaveCount(3);
  expectInSync(await getPhases(page));

  const second = await context.newPage();
  await second.goto('/');
  await expect(second.locator('.on-button.blink')).toHaveCount(3);
  await second.waitForTimeout(200);
  expectInSync(await getPhases(second));
  // buttons that are created again start new
  await page.bringToFront();
  await page.getByRole('button', { name: 'System' }).tap();
  await page.getByRole('button', { name: 'Faders' }).tap();
  await expect(page.locator('.on-button.blink')).toHaveCount(3);
  await page.waitForTimeout(200);
  expectInSync(await getPhases(page));
});
