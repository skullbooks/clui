import { defineConfig, devices } from '@playwright/test';

// Own ports, so that the tests never use a running dev server, which may be connected to a real mixer
const APP_PORT = 5299;
export const MOCK_PORT = 8099;

export default defineConfig({
  testDir: './e2e',
  // all tests use the same mock mixer port, each one gets a new mock
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    // one of the 22 inch touch screens
    { name: 'touch', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 }, hasTouch: true } },
  ],
  webServer: {
    command: `vite build --outDir node_modules/.cache/e2e --emptyOutDir --logLevel warn && vite preview --outDir node_modules/.cache/e2e --port ${APP_PORT} --strictPort`,
    env: { VITE_MIXER_IP: `localhost:${MOCK_PORT}` },
    port: APP_PORT,
    reuseExistingServer: false,
  },
});
