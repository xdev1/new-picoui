import { defineConfig } from 'vitest/config';

// `vite build` builds the package, an entry each; a backend's library stays outside, the app has it. The tests run
// in plain Node: the package needs no DOM.
export default defineConfig({
  build: {
    target: 'es2024',
    lib: {
      entry: {
        index: 'src/main/index.ts',
        reading: 'src/main/reading/index.ts',
        engine: 'src/main/engine/index.ts',
        wire: 'src/main/wire/index.ts',
        supabase: 'src/main/supabase/index.ts',
      },
      formats: ['es'],
    },
    rolldownOptions: { external: [/^@supabase\//] },
  },
  test: { environment: 'node', include: ['src/test/**/*.test.ts'] },
});
