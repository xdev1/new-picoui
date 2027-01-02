import { playwright } from '@vitest/browser-playwright';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// Only for the tests: the package has no build. They run in Chromium (forms, modal dialogs), on picoui's source (the
// condition `source`).
export default defineConfig({
  resolve: { conditions: ['source', ...defaultClientConditions] },
  test: {
    include: ['src/test/**/*.test.{ts,tsx}'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      screenshotDirectory: '.generated/screenshots',
      instances: [{ browser: 'chromium' }],
    },
  },
});
