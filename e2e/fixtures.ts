import { test as base, expect, Locator } from '@playwright/test';
import { APP_URL, MOCK_PORT } from '../playwright.config';
import { startMockMixer } from '../tools/mock-mixer/server.mjs';

interface Point { x: number; y: number }

/** Real touch events with any number of fingers. A mouse does not show touch problems. */
interface Touch {
  /** Put down one finger in the center of each element or at a point, in addition to the ones already down */
  down(...targets: (Locator | Point)[]): Promise<void>;
  /** Move the fingers, in the order they were put down. Leave out fingers that stay where they are. */
  move(...distances: Point[]): Promise<void>;
  /** Lift all fingers */
  up(): Promise<void>;
}

interface Fixtures {
  mixerPort: number;
  /** Mock mixer with a fresh state: check `messages` and `state`, or change values with `set()` */
  mixer: Awaited<ReturnType<typeof startMockMixer>>;
  touch: Touch;
}

export async function getCenter(target: Locator): Promise<Point> {
  const box = await target.boundingBox();
  if (!box) throw new Error(`not visible: ${target}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export const test = base.extend<Fixtures>({
  // Playwright requires the empty pattern
  // eslint-disable-next-line no-empty-pattern
  mixerPort: async ({}, provide, { parallelIndex }) => provide(MOCK_PORT + parallelIndex),

  // the app connects to the address that is stored in the browser
  storageState: async ({ mixerPort }, provide) => provide({
    cookies: [],
    origins: [{ origin: APP_URL, localStorage: [{ name: 'clui.mixerAddress', value: `localhost:${mixerPort}` }] }],
  }),

  mixer: [async ({ mixerPort }, provide) => {
    const mixer = await startMockMixer(mixerPort);
    await provide(mixer);
    await mixer.stop();
  }, { auto: true }],

  touch: async ({ page }, provide) => {
    const session = await page.context().newCDPSession(page);
    let fingers: Point[] = [];
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Point[]) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((point, id) => ({ ...point, id })) });

    await provide({
      async down(...targets) {
        for (const target of targets) {
          fingers = [...fingers, 'boundingBox' in target ? await getCenter(target) : target];
          await send('touchStart', fingers);
        }
      },
      async move(...distances) {
        const start = fingers;
        const STEPS = 10;
        for (let step = 1; step <= STEPS; step++) {
          fingers = start.map((point, i) => ({
            x: point.x + (distances[i]?.x ?? 0) * step / STEPS,
            y: point.y + (distances[i]?.y ?? 0) * step / STEPS,
          }));
          await send('touchMove', fingers);
        }
      },
      async up() {
        fingers = [];
        await send('touchEnd', []);
      },
    });
  },
});

export { expect };
