import { defineConfig } from 'vitest/config';

/** Checks on the real mixer, through the guard in tools/real-mixer. Only run them when the owner allows it. */
export default defineConfig({
  test: {
    include: ['tools/**/*.mixer.ts'],
    // all tests change the same mixer
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 15_000,
  },
});
