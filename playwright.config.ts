import { defineConfig, devices } from '@playwright/test';

// Own ports, so that the tests never use a running dev server, which may be connected to a real mixer
// With another offset, the tests of two working copies can run at the same time
const PORT_OFFSET = Number(process.env.E2E_PORT_OFFSET ?? 0);
const APP_PORT = 5299 + PORT_OFFSET;
export const APP_URL = `http://localhost:${APP_PORT}`;
/** Port of the mock mixer of the first worker, the others use the next ones */
export const MOCK_PORT = 8110 + PORT_OFFSET;

export default defineConfig({
  testDir: './e2e',
  // each worker has its own mock mixer port, and each test gets a new mock
  fullyParallel: true,
  workers: process.env.CI ? 4 : 6,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: APP_URL,
    trace: 'retain-on-failure',
    // a missing button is reported soon, not at the end of the test time
    actionTimeout: 5_000,
  },
  projects: [
    // one of the 22 inch touch screens
    { name: 'touch', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 }, hasTouch: true } },
  ],
  webServer: {
    command: `vite build --outDir node_modules/.cache/e2e --emptyOutDir --logLevel warn && vite preview --outDir node_modules/.cache/e2e --port ${APP_PORT} --strictPort`,
    // never the real mixer, also when a test forgets to set the address
    env: { VITE_MIXER_IP: '' },
    port: APP_PORT,
    reuseExistingServer: false,
  },
});
