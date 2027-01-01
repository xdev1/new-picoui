import { defineConfig } from 'vitest/config';

// `vite build` builds the package, an entry each. The tests run in plain Node: the package needs no DOM.
export default defineConfig({
  build: {
    target: 'es2024',
    lib: {
      entry: {
        index: 'src/main/index.ts',
        reading: 'src/main/reading/index.ts',
        engine: 'src/main/engine/index.ts',
        postgres: 'src/main/postgres/index.ts',
        wire: 'src/main/wire/index.ts',
      },
      formats: ['es'],
    },
  },
  test: { environment: 'node', include: ['src/test/**/*.test.ts'] },
});
