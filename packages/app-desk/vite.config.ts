import { defaultClientConditions, defineConfig } from 'vite';

export default defineConfig({
  // picoui is read from its source, not from `dist/`.
  resolve: { conditions: ['source', ...defaultClientConditions] },
  // Not Vite's default port: pico:apps may run beside it.
  server: { port: 5180 },
  build: {
    target: 'es2024',
    cssTarget: 'esnext',
  },
});
