import type { Backend } from './ports.js';

export { backend, hasBackend };

// The one place that names an adapter. The build has only the chosen one: the condition is known when it is built.
const created: Backend | null = import.meta.env.VITE_BACKEND === 'in-memory'
  ? await (await import('./infra/in-memory/index.js')).createBackend()
  : (await import('./infra/supabase/index.js')).createBackend();

/** Whether the page has a backend: not while the chosen adapter lacks its configuration. */
function hasBackend(): boolean {
  return created !== null;
}

/** The page's backend: the shell's ports, on the adapter the build chose (`VITE_BACKEND`). */
function backend(): Backend {
  if (!created) {
    throw new Error('No backend.');
  }

  return created;
}
