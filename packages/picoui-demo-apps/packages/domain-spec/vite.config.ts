import { defineConfig } from 'vitest/config';

// Only for the tests, in plain Node: the package has no build and needs no DOM.
export default defineConfig({
  test: { environment: 'node', include: ['src/test/**/*.test.ts'] },
});
