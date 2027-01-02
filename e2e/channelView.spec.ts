import { Page } from '@playwright/test';
import { expect, getCenter, test } from './fixtures';

async function openChannel(page: Page, channelId: string) {
  await page.goto('/');
  await page.locator(`[data-channel="${channelId}"]`).getByRole('button', { name: 'SEL' }).tap();
  await page.getByRole('button', { name: 'Channel', exact: true }).tap();
}

test('gate and compressor', async ({ page, mixer, touch }) => {
  Object.assign(mixer.state, { 'i.0.gate.thresh': 0.5, 'i.0.gate.bypass': 1, 'i.0.dyn.ratio': 0.25 });
  await openChannel(page, 'i.0');
  const threshold = page.getByRole('slider', { name: 'Gate Threshold' });
  const ratio = page.getByRole('slider', { name: 'Compressor Ratio' });
  await expect(threshold).toHaveAttribute('aria-valuetext', '-42.0 dB');
  await expect(ratio).toHaveAttribute('aria-valuetext', '4.0 : 1');

  // both at the same time, turning right gives more ratio
  await touch.down(threshold, ratio);
  await touch.move({ x: 0, y: -60 }, { x: 0, y: -30 });
  await touch.up();
  await expect.poll(() => mixer.state['i.0.dyn.ratio']).toBeCloseTo(0.15, 2);
  expect(mixer.state['i.0.gate.thresh']).toBeCloseTo(0.7, 2);

  await page.getByRole('button', { name: 'Gate ON' }).tap();
  await expect.poll(() => mixer.state['i.0.gate.bypass']).toBe(0);

  mixer.setMeter('i.0', [200, 200, 200, 0, 0, 110]);
  const gate = page.getByRole('status', { name: 'Gate state' });
  await expect(gate).toHaveText('CLOSED');
  // a big block with the text size of the buttons, and the panel does not move when the state changes
  const getFontSize = (element: Element) => getComputedStyle(element).fontSize;
  expect(await gate.evaluate(getFontSize)).toBe(await page.locator('.gate-led + .button').evaluate(getFontSize));
  const closed = (await gate.boundingBox())!;
  expect(closed.width).toBeGreaterThan(120);
  expect(closed.height).toBeGreaterThan(38);
  await expect(page.getByRole('meter', { name: 'Gain reduction' }).locator('.lit')).not.toHaveCount(0);
  mixer.setMeter('i.0', [200, 200, 200, 0, 0, 255]);
  await expect(gate).toHaveText('OPEN');
  expect(await gate.boundingBox()).toEqual(closed);
});

test('sends and groups, also for the other side of a stereo link', async ({ page, mixer }) => {
  Object.assign(mixer.state, { 'i.0.stereoIndex': 0, 'i.1.stereoIndex': 1, 'a.1.name': 'DRUMS', 'i.0.mgmask': 1 });
  await openChannel(page, 'i.0');
  const send = page.getByRole('group', { name: 'AUX 2' });
  await expect(send.getByText('DRUMS')).toBeVisible();
  await send.getByRole('slider').press('ArrowUp');
  // pre fader green, post fader yellow, FX blue
  const led = (name: string) => page.getByRole('group', { name, exact: true }).locator('.knob-led').first();
  await expect(led('AUX 2')).toHaveCSS('fill', 'rgb(67, 160, 71)');
  await expect(led('FX 1')).toHaveCSS('fill', 'rgb(79, 195, 247)');
  await send.getByRole('button', { name: 'ON' }).tap();
  await send.getByRole('button', { name: 'AUX 2 post fader' }).tap();
  await expect(led('AUX 2')).toHaveCSS('fill', 'rgb(255, 179, 0)');
  await expect.poll(() => ['value', 'mute', 'post'].map(name => mixer.state[`i.1.aux.1.${name}`])).toEqual([0.01, 1, 1]);

  await page.getByRole('button', { name: 'DCA 3' }).tap();
  await page.getByRole('button', { name: 'Mute group 2' }).tap();
  await expect.poll(() => [mixer.state['i.1.vca'], mixer.state['i.1.mgmask']]).toEqual([2, 3]);
  await page.getByRole('button', { name: 'DCA 3' }).tap();
  await expect.poll(() => mixer.state['i.0.vca']).toBe(-1);
});

test('preamp follows the patch, 48V must be held', async ({ page, mixer }) => {
  await openChannel(page, 'i.0');
  await page.getByRole('button', { name: 'Patch' }).tap();
  await page.getByRole('dialog').getByRole('button', { name: 'In 6', exact: true }).tap();
  await expect.poll(() => mixer.state['i.0.src']).toBe('hw.5');

  const phantom = page.getByRole('button', { name: 'Phantom power, hold' });
  await phantom.tap();
  await page.waitForTimeout(1000);
  expect(mixer.state['hw.5.phantom']).toBe(0);
  await phantom.click({ delay: 1000 });
  await expect.poll(() => mixer.state['hw.5.phantom']).toBe(1);
  expect(mixer.state['hw.0.phantom']).toBe(0);

  await page.getByRole('textbox', { name: 'Name' }).fill('Kick^in');
  await page.getByRole('textbox', { name: 'Name' }).press('Enter');
  await expect.poll(() => mixer.state['i.0.name']).toBe('Kick_in');
});

test('graphic EQ of an AUX', async ({ page, mixer, touch }) => {
  await openChannel(page, 'a.0');
  const [first, second] = ['20 Hz', '1k Hz'].map(name => page.getByRole('slider', { name, exact: true }));
  await touch.down(first, second);
  await touch.move({ x: 0, y: 50 }, { x: 0, y: -50 });
  await touch.up();
  await expect.poll(() => Number(mixer.state['a.0.eq.peak.17'])).toBeGreaterThan(0.55);
  expect(mixer.state['a.0.eq.peak.0']).toBeLessThan(0.45);
});

test('spectrum is switched on by hand and then follows the selection', async ({ page, context, mixer }) => {
  mixer.state['var.rta'] = '';
  await openChannel(page, 'i.0');
  await page.getByRole('button', { name: 'Spectrum' }).tap();
  await expect.poll(() => mixer.state['var.rta']).toBe('i.0');
  await expect(page.locator('.spectrum polygon')).toHaveAttribute('points', /,/);

  const second = await context.newPage();
  await second.goto(page.url());
  await second.locator('[data-channel="i.3"]').getByRole('button', { name: 'SEL' }).tap();
  await expect.poll(() => mixer.state['var.rta']).toBe('i.3');
});

test('the channel view fits on the screen', async ({ page }) => {
  for (const [channelId, height] of [['i.0', 1080], ['a.0', 1080], ['a.0', 970], ['m', 970], ['f.0', 1010], ['f.2', 1010]] as const) {
    await page.setViewportSize({ width: 1920, height });
    if (channelId.startsWith('f.')) {
      await openChannel(page, 'i.0');
      await page.getByRole('button', { name: `Open FX ${Number(channelId.slice(2)) + 1}` }).tap();
      await expect(page.getByRole('region', { name: 'Effect' })).toBeVisible();
    } else {
      await openChannel(page, channelId);
    }
    const overflow = await page.locator('.channel-view').evaluate(view => [view.scrollHeight - view.clientHeight, view.scrollWidth - view.clientWidth]);
    expect(overflow, channelId).toEqual([0, 0]);
  }
});

test('fader and mute in the channel view', async ({ page, mixer, touch }) => {
  mixer.state['i.0.mix'] = 0.5;
  await openChannel(page, 'i.0');
  const panel = page.getByRole('region', { name: 'Channel' });
  await touch.down(panel.getByRole('slider', { name: 'Fader' }), panel.getByRole('button', { name: 'ON' }));
  await touch.move({ x: 0, y: -40 });
  await touch.up();
  await expect.poll(() => mixer.state['i.0.mute']).toBe(1);
  expect(mixer.state['i.0.mix']).toBeGreaterThan(0.55);
});

test('< and > step through all channels, and stay at the same place', async ({ page }) => {
  await openChannel(page, 'i.0');
  const panel = page.getByRole('region', { name: 'Channel' });
  const next = panel.getByRole('button', { name: 'Next channel' });
  const steps = page.locator('.channel-steps');
  await expect(panel.getByRole('button', { name: 'Previous channel' })).toBeDisabled();
  const place = await steps.boundingBox();

  const names: string[] = [];
  while (await next.isEnabled()) {
    await next.tap();
    names.push(await steps.locator('strong').innerText());
    expect(await steps.boundingBox(), names.at(-1)).toEqual(place);
  }
  expect(names).toHaveLength(54);
  expect(names.slice(22, 25)).toEqual(['CH 24', 'LINE L', 'LINE R']);
  expect(names.at(-1)).toBe('MASTER');

  await panel.getByRole('button', { name: 'Previous channel' }).tap();
  await expect(steps).toContainText('DCA 6');
  await page.getByRole('button', { name: 'Faders' }).tap();
  await page.getByText('DCA', { exact: true }).first().tap();
  await expect(page.locator('[data-channel="v.5"]').getByRole('button', { name: 'SEL' })).toHaveAttribute('aria-pressed', 'true');
});

test('slope of the filters, also on the other side of a stereo link', async ({ page, mixer }) => {
  Object.assign(mixer.state, { 'i.0.stereoIndex': 0, 'i.1.stereoIndex': 1 });
  await openChannel(page, 'i.0');
  const slope = (filter: string, value: number) => page.getByRole('group', { name: `${filter} slope` }).getByRole('button', { name: `${value} dB per octave` });
  await expect(slope('HPF', 12)).toHaveClass(/lit/);
  await slope('HPF', 36).tap();
  await slope('LPF', 24).tap();
  await expect(slope('HPF', 36)).toHaveClass(/lit/);
  await expect(slope('HPF', 12)).not.toHaveClass(/lit/);
  await expect.poll(() => ['i.0', 'i.1'].flatMap(id => [mixer.state[`${id}.eq.hpf.slope`], mixer.state[`${id}.eq.lpf.slope`]])).toEqual([2, 1, 2, 1]);
});

test('FX settings: reverb, delay by note and tempo, change of the type', async ({ page, mixer, touch }) => {
  Object.assign(mixer.state, { 'f.0.fxtype': 0, 'f.0.par1': 0.5, 'f.1.fxtype': 0, 'f.2.fxtype': 1, 'f.2.par1': 0.4, 'f.2.par2': 0.5, 'f.2.bpm': 120 });
  await openChannel(page, 'i.0');
  const open = (fx: number) => page.getByRole('button', { name: `Open FX ${fx}` }).tap();
  const effect = page.getByRole('region', { name: 'Effect' });
  const knob = (name: string) => effect.getByRole('slider', { name: `Effect ${name}` });
  await expect(effect).toHaveCount(0);

  await open(1);
  await expect(knob('Time')).toHaveAttribute('aria-valuetext', '1.55 s');
  await touch.down(knob('Time'), knob('Pre-delay'));
  await touch.move({ x: 0, y: -60 }, { x: 0, y: -90 });
  await touch.up();
  await expect.poll(() => mixer.state['f.0.par1']).toBeCloseTo(0.7, 2);
  expect(mixer.state['f.0.par6']).toBeCloseTo(0.3, 2);

  await open(3);
  const note = effect.getByRole('button', { name: '1/4', exact: true });
  await expect(note).not.toHaveClass(/lit/);
  await note.tap();
  await expect(note).toHaveClass(/lit/);
  await expect(knob('Time')).toHaveAttribute('aria-valuetext', '125 ms');
  expect([mixer.state['f.2.par1'], mixer.state['f.2.par2']]).toEqual([0, 0.125]);
  await knob('Tempo').press('ArrowUp');
  await expect.poll(() => mixer.state['f.2.bpm']).toBeGreaterThan(120);

  // the settings of the old effect are lost, so it asks first
  await open(2);
  await effect.getByRole('button', { name: 'Delay' }).tap();
  expect(mixer.state['f.1.fxtype']).toBe(0);
  await page.getByRole('dialog').getByRole('button', { name: 'Change to Delay' }).tap();
  await expect(knob('Feedback')).toHaveAttribute('aria-valuetext', '30 %');
  expect([mixer.state['f.1.fxtype'], mixer.state['f.1.bypass'], mixer.state['f.0.fxtype']]).toEqual([1, 0, 0]);
});

test('pinch in the EQ changes the Q of the band between the fingers, or of the held one', async ({ page, mixer, touch }) => {
  await openChannel(page, 'i.0');
  const read = (band: number) => ['freq', 'gain', 'q'].map(value => Number(mixer.state[`i.0.eq.b${band}.${value}`]));
  const before = [1, 2, 3, 4].map(read);
  const point = (band: number) => getCenter(page.getByTestId(`eq-point-${band}`));

  // above and beside band 2, no finger is on it
  const { x, y } = await point(2);
  await touch.down({ x: x - 80, y: y - 60 }, { x: x + 80, y: y - 70 });
  await touch.move({ x: -40, y: 0 }, { x: 40, y: 0 });
  await expect(page.getByTestId('eq-point-2')).toContainText('Q 0.6');
  await touch.up();
  await expect(page.getByTestId('eq-point-2')).not.toContainText('Q');
  await expect.poll(() => read(2)[2]).toBeLessThan(before[1][2] - 0.05);
  expect([1, 2, 3, 4].map(band => read(band).slice(0, 2))).toEqual(before.map(values => values.slice(0, 2)));
  expect([1, 3, 4].map(band => read(band)[2])).toEqual([0, 2, 3].map(i => before[i][2]));

  // band 4 is held and moved, the second finger is closer to band 1 and 2
  await touch.down(page.getByTestId('eq-point-4'));
  await touch.move({ x: 0, y: -50 });
  await expect.poll(() => read(4)[1]).toBeGreaterThan(before[3][1] + 0.05);
  await page.waitForTimeout(200); // until the last step has arrived
  const moved = read(4);
  await touch.down({ x, y: y + 80 });
  await touch.move({ x: 0, y: 0 }, { x: 150, y: 0 });
  await touch.up();
  // closer fingers make it narrower, and the band stays where it is
  await expect.poll(() => read(4)[2]).toBeGreaterThan(before[3][2] + 0.03);
  expect(read(4).slice(0, 2)).toEqual(moved.slice(0, 2));
});

test('two fingers on two bands move both', async ({ page, mixer, touch }) => {
  await openChannel(page, 'i.0');
  const q = mixer.state['i.0.eq.b1.q'];
  await touch.down(page.getByTestId('eq-point-1'), page.getByTestId('eq-point-3'));
  await touch.move({ x: 0, y: -60 }, { x: 0, y: 60 });
  await touch.up();
  await expect.poll(() => Number(mixer.state['i.0.eq.b3.gain'])).toBeLessThan(0.45);
  expect(mixer.state['i.0.eq.b1.gain']).toBeGreaterThan(0.55);
  expect(mixer.state['i.0.eq.b1.q']).toBe(q);
});

test('the EQ shows the de-esser while it is on', async ({ page, mixer, touch }) => {
  Object.assign(mixer.state, { 'i.0.deesser.freq': 0.5, 'i.0.deesser.threshold': 0.5 });
  await openChannel(page, 'i.0');
  const point = page.getByTestId('eq-point-D');
  await expect(page.getByTestId('eq-point-1')).toBeVisible();
  await expect(point).toHaveCount(0);
  await page.getByRole('button', { name: 'De-esser ON' }).tap();
  await expect(page.getByTestId('de-esser')).toBeVisible();
  await touch.down(point);
  await touch.move({ x: 30, y: -40 });
  await touch.up();
  await expect.poll(() => Number(mixer.state['i.0.deesser.freq'])).toBeGreaterThan(0.55);
  expect(mixer.state['i.0.deesser.freq']).toBeLessThan(0.8);
  expect(mixer.state['i.0.deesser.threshold']).toBeGreaterThan(0.6);
});
