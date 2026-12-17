import { constant } from '../../main/components/shared/utils.js';
import type { UploadedFile, UploadService, UploadServiceParams } from '../../main/index.js';

export { createFileService, createStagedFileService };

const authors = constant(['Anna Schmidt', 'Ben Becker', 'Jonas Weber', 'Mia Schulz']);

const titles = constant(
  [
    ['Meeting minutes', 'pdf', 'application/pdf'],
    ['Budget', 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['Contract', 'docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['Architecture', 'png', 'image/png'],
    ['Team photo', 'jpg', 'image/jpeg'],
    ['Notes', 'txt', 'text/plain'],
  ] as const,
);

const DAY_MS = 24 * 60 * 60 * 1000;

const TICK_MS = 100;

type FileStore = {
  files: Map<string, UploadedFile>;
  send: (params: UploadServiceParams) => Promise<UploadedFile>;
};

// The service of a made-up place with 120 files (the same on every load of the page): it answers after a delay, stops
// when the signal is aborted, and keeps the changes until the page is loaded again.
function createFileService(): UploadService {
  return serviceOf(createStore());
}

// The same, whose uploads are added only by `commit`.
function createStagedFileService(): UploadService {
  const store = createStore();
  const staged = new Map<string, UploadedFile>();

  return {
    ...serviceOf(store),
    upload: async (params) => {
      const file = await store.send(params);
      const id = crypto.randomUUID();

      staged.set(id, file);

      return id;
    },
    commit: async (ids) => {
      await sleep(400);

      for (const id of ids) {
        const file = staged.get(id);

        if (file !== undefined) {
          store.files.set(file.name, file);
          staged.delete(id);
        }
      }
    },
    discard: async (ids) => {
      await sleep(100);
      ids.forEach((id) => staged.delete(id));
    },
  };
}

function serviceOf({ files, send }: FileStore): UploadService {
  return {
    list: async (signal) => {
      await sleep(300, signal);

      return [...files.values()];
    },
    upload: async (params) => {
      const file = await send(params);

      files.set(file.name, file);
    },
    rename: async (name, newName) => {
      await sleep(400);

      if (files.has(newName)) {
        throw new Error(`A file "${newName}" exists already.`);
      }

      const file = files.get(name);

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

function createStore(): FileStore {
  return {
    files: new Map(Array.from({ length: 120 }, (_, index) => fileOf(index)).map((file) => [file.name, file])),
    send: async ({ file, signal, onProgress }) => {
      const steps = Math.max(5, Math.min(40, Math.round(file.size / 50_000)));

      for (let step = 1; step <= steps; step++) {
        await sleep(TICK_MS, signal);
        onProgress(step / steps);
      }

      return {
        name: file.name,
        size: file.size,
        author: authors[0],
        date: new Date(),
        url: URL.createObjectURL(file),
      };
    },
  };
}

// The same made-up file for the same index.
function fileOf(index: number): UploadedFile {
  const [title, extension] = titles[index % titles.length] ?? titles[0];
  const name = `${title} ${String(index + 1).padStart(3, '0')}.${extension}`;

  return {
    name,
    size: ((index * 7919) % 3_000_000) + 1200,
    author: authors[index % authors.length] ?? 'Anna Schmidt',
    date: new Date(Date.UTC(2026, 11, 1) - ((index * 37) % 500) * DAY_MS - (index % 24) * 3_600_000),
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
