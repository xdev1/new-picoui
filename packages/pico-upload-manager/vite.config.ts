import { playwright } from '@vitest/browser-playwright';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// `vite build` builds the package; picoui, React and Vue stay outside, the app has one of each. The tests run in
// Chromium (modal dialogs, streams that compress: jsdom has neither) on picoui's source (the condition `source`).
export default defineConfig({
  resolve: { conditions: ['source', ...defaultClientConditions] },
  build: {
    target: 'es2024',
    lib: {
      entry: {
        index: 'src/main/index.ts',
        'upload-manager': 'src/main/upload-manager.ts',
        react: 'src/main/react.ts',
        vue: 'src/main/vue.ts',
      },
      formats: ['es'],
    },
    rolldownOptions: { external: [/^picoui($|\/)/, /^react($|\/)/, /^react-dom($|\/)/, /^vue($|\/)/] },
  },
  test: {
    include: ['src/test/**/*.browser.test.{ts,tsx}'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      screenshotDirectory: '.generated/screenshots',
      instances: [{ browser: 'chromium' }],
    },
  },
});
