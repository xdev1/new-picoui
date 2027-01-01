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
        disk: 'src/main/disk/index.ts',
        'file-system': 'src/main/file-system/index.ts',
        postgres: 'src/main/postgres/index.ts',
        s3: 'src/main/s3/index.ts',
        wire: 'src/main/wire/index.ts',
      },
      formats: ['es'],
    },
    // The disk's entry runs on a server only.
    rollupOptions: { external: /^node:/ },
  },
  test: { environment: 'node', include: ['src/test/**/*.test.ts'] },
});
