import { defineConfig } from 'vite';

// The server and the command for its users, for Node; the shell's own build is `vite.config.ts`.
export default defineConfig({
  publicDir: false,
  build: {
    ssr: true,
    outDir: 'dist/server',
    target: 'node26',
    rolldownOptions: {
      input: { main: 'src/server/main.ts', 'save-user': 'src/server/save-user.ts' },
    },
  },
});
