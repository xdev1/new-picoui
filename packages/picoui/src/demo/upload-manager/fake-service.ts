import { constant } from '../../main/components/shared/utils.js';
import type { UploadedFile, UploadService } from '../../main/index.js';

export type { ServerBehavior };
export { createFakeService, isServerBehavior };

const BEHAVIORS = constant(['works', 'slow', 'fails']);

type ServerBehavior = (typeof BEHAVIORS)[number];

const AUTHORS = constant(['Admin', 'AnnaBecker', 'JonasWeber', 'MiaSchulz']);

const FILES = constant(
  [
    ['Meeting minutes', 'pdf', 'application/pdf'],
    ['Budget', 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['Contract', 'docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['Architecture', 'png', 'image/png'],
    ['Team photo', 'jpg', 'image/jpeg'],
    ['Notes', 'txt', 'text/plain'],
  ] as const,
);

const DAY = 24 * 60 * 60 * 1000;

const TICK = 100;

function isServerBehavior(value: string): value is ServerBehavior {
  return BEHAVIORS.some((behavior) => behavior === value);
}

// A made-up place with 120 files (the same on every load of the page), behind the manager's service: it
// answers after a delay, stops when the signal is aborted, and keeps uploads (replacing a file with the same
// name), renames (a taken name refused) and deletes until the page is loaded again.
function createFakeService(behavior: () => ServerBehavior, isStaged: () => boolean): UploadService {
  const files = new Map(Array.from({ length: 120 }, (_, index) => fakeAttachment(index)).map((a) => [a.name, a]));
  const staged = new Map<string, UploadedFile>();
  let stagedCount = 0;

  return {
    list: async (signal) => {
      await sleep(behavior() === 'slow' ? 2000 : 300, signal);

      if (behavior() === 'fails') {
        throw new Error('The server answered 500 Internal Server Error');
      }

      return [...files.values()];
    },
    upload: async ({ file, signal, onProgress }) => {
      const steps = Math.max(5, Math.min(40, Math.round(file.size / 50_000)));

      for (let step = 1; step <= steps; step++) {
        await sleep(TICK, signal);
        onProgress(step / steps);
      }

      const uploaded = {
        name: file.name,
        size: file.size,
        author: 'Admin',
        date: new Date(),
        url: URL.createObjectURL(file),
      };

      // Staged: kept apart until it is committed; direct: added at once.
      if (!isStaged()) {
        files.set(file.name, uploaded);

        return undefined;
      }

      const id = `staged-${++stagedCount}`;

      staged.set(id, uploaded);

      return id;
    },
    commit: async (ids) => {
      await sleep(400);

      if (behavior() === 'fails') {
        throw new Error('The server answered 500 Internal Server Error');
      }

      for (const id of ids) {
        const file = staged.get(id);

        if (file !== undefined) {
          files.set(file.name, file);
          staged.delete(id);
        }
      }
    },
    discard: async (ids) => {
      await sleep(100);

      for (const id of ids) {
        staged.delete(id);
      }
    },
    rename: async (name, newName) => {
      await sleep(400);

      const file = files.get(name);

      if (behavior() === 'fails') {
        throw new Error('The server answered 500 Internal Server Error');
      }

      if (files.has(newName)) {
        throw new Error(`A file "${newName}" exists already.`);
      }

      if (file !== undefined) {
        files.delete(name);
        files.set(newName, { ...file, name: newName });
      }
    },
    delete: async (name) => {
      await sleep(400);
      files.delete(name);
    },
  };
}

// The same made-up file for the same index.
function fakeAttachment(index: number): UploadedFile {
  const [title, extension] = FILES[index % FILES.length] ?? FILES[0];
  const name = `${title} ${String(index + 1).padStart(3, '0')}.${extension}`;

  return {
    name,
    size: ((index * 7919) % 3_000_000) + 1200,
    author: AUTHORS[index % AUTHORS.length] ?? 'Admin',
    date: new Date(Date.UTC(2026, 11, 1) - ((index * 37) % 500) * DAY - (index % 24) * 3_600_000),
    url: `data:text/plain,${encodeURIComponent(`A made-up file: ${name}`)}`,
  };
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);

    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });
}
