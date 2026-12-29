import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // host: true makes the dev server reachable from tablets in the same network
  server: { host: true, port: 5200, strictPort: true },
  // relative, so that the files work in any folder of a web server
  base: './',
  // the licenses of the bundled packages must be part of the published files
  build: { outDir: 'build', license: { fileName: 'licenses.md' } },
  test: {
    include: ['{src,tools}/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
  },
});
