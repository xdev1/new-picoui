import { playwright } from '@vitest/browser-playwright';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// `vite build` builds the package; Chart.js and picoui stay outside, the app has one of each. The tests run in Chromium
// (a canvas and computed styles: jsdom has neither) on picoui's source (the condition `source`).
export default defineConfig({
  resolve: { conditions: ['source', ...defaultClientConditions] },
  build: {
    target: 'es2024',
    lib: { entry: { index: 'src/main/index.ts' }, formats: ['es'] },
    rolldownOptions: { external: [/^chart\.js($|\/)/, /^picoui($|\/)/] },
  },
  test: {
    include: ['src/test/**/*.browser.test.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      screenshotDirectory: '.generated/screenshots',
      instances: [{ browser: 'chromium' }],
    },
  },
});
