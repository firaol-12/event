import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Several tests make dozens of requests (and hash passwords); 5 s is too tight on a busy machine
    testTimeout: 20_000,
  },
});
