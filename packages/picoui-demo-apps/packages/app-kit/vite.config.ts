import react from '@vitejs/plugin-react';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// Only for the tests: the package has no build. picoui is read from its source (the condition `source`).
export default defineConfig({
  resolve: { conditions: ['source', ...defaultClientConditions] },
  plugins: [react()],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
          include: ['src/test/**/*.test.{ts,tsx}'],
          exclude: ['src/test/**/*.server.test.ts'],
        },
      },
      // Plain Node, without a DOM.
      { extends: true, test: { name: 'server', environment: 'node', include: ['src/test/**/*.server.test.ts'] } },
    ],
  },
});
