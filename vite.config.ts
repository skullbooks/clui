import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // host: true makes the dev server reachable from tablets in the same network
  server: { host: true, port: 5200, strictPort: true },
  build: { outDir: 'build' },
  test: {
    include: ['{src,tools}/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
  },
});
