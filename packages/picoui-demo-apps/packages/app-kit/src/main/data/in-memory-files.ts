import type { FileRef, FileStore, InMemoryFilesOptions } from '../api/index.js';

export { inMemoryFiles };

/**
 * The files' port in memory, for demos and tests: what is uploaded stays until the page is left. A file it did not
 * get (a made-up record's) has no content (`url` gives `undefined`).
 */
function inMemoryFiles({ user = '', delay = 0 }: InMemoryFilesOptions = {}): FileStore {
  const contents = new Map<string, File>();
  const urls = new Map<string, string>();
  const steps = 10;

  return {
    async upload(file, { signal, onProgress } = {}): Promise<FileRef> {
      for (let step = 1; step <= steps && delay > 0; step++) {
        await new Promise((resolve) => setTimeout(resolve, delay / steps));
        signal?.throwIfAborted();
        onProgress?.((file.size * step) / steps, file.size);
      }

      signal?.throwIfAborted();

      const id = crypto.randomUUID();

      contents.set(id, file);

      return {
        id,
        name: file.name,
        type: file.type,
        size: file.size,
        uploadedBy: user,
        uploadedAt: Temporal.Now.instant(),
      };
    },

    async discard(files) {
      for (const { id } of files) {
        const url = urls.get(id);

        if (url !== undefined) {
          URL.revokeObjectURL(url);
        }

        urls.delete(id);
        contents.delete(id);
      }
    },

    url({ id }) {
      const file = contents.get(id);

      return file === undefined ? undefined : urls.getOrInsertComputed(id, () => URL.createObjectURL(file));
    },
  };
}
