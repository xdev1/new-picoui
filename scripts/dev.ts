// `npm run dev`: picoui's explorer, and beside it App Desk on its backend in the page's memory, which the explorer's
// menu opens: one process with a server each. The arguments are the explorer's server's.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';

const { values } = parseArgs({
  options: {
    open: { type: 'boolean' },
    host: { type: 'string' },
    port: { type: 'string' },
    strictPort: { type: 'boolean' },
  },
});

// What the explorer's pages are made from.
for (const script of ['elements', 'examples']) {
  const { status } = spawnSync('npm', ['run', script, '-w', 'picoui'], { stdio: 'inherit' });

  if (status !== 0) {
    process.exit(status ?? 1);
  }
}

const packageOf = (name: string) => join(import.meta.dirname, '..', 'packages', name);

const serve = async (name: string, server: Record<string, unknown>) => {
  const root = packageOf(name);
  const created = await createServer({ root, configFile: join(root, 'vite.config.ts'), server });

  await created.listen();

  return created;
};

const explorer = await serve('picoui', {
  ...(values.open === undefined ? {} : { open: values.open }),
  ...(values.host === undefined ? {} : { host: values.host }),
  ...(values.port === undefined ? {} : { port: Number(values.port) }),
  ...(values.strictPort === undefined ? {} : { strictPort: values.strictPort }),
});

explorer.printUrls();
explorer.bindCLIShortcuts({ print: true });

process.env['VITE_BACKEND'] = 'in-memory';

// A port that is taken (an App Desk that runs already) leaves the explorer running.
try {
  await serve('app-desk', { strictPort: true });
} catch (error) {
  explorer.config.logger.warn(`App Desk was not started: ${String(error)}`);
}
