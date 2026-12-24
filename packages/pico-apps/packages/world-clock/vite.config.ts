import { defaultClientConditions, defineConfig } from 'vite';

// One module with everything in it, also its own copy of picoui: the shell loads it by its URL.
export default defineConfig({
  resolve: { conditions: ['source', ...defaultClientConditions] },
  build: {
    target: 'es2024',
    cssTarget: 'esnext',
    lib: { entry: 'src/main/index.ts', formats: ['es'], fileName: () => 'index.js' },
  },
});
