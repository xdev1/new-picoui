import type { FileItem, UploadFunction } from 'picoui';

import type { FileRef, FileStore } from '../api/index.js';
import type { FormCore } from './form-core.js';

export type { FormFiles };
export { createFormFiles };

/**
 * The files of a form's field: those the record has already, and those uploaded now by picoui's file upload. An
 * uploaded file is staged until the form is saved with it; one that no save took is discarded.
 */
type FormFiles = {
  /** The files that were there at the start and are not removed. */
  kept(): readonly FileRef[];
  removeKept(id: string): void;
  readonly upload: UploadFunction;
  /** What picoui's file upload has now. */
  change(items: readonly FileItem[]): void;
  /** Another number after each reset: the file upload is made anew then. */
  round(): number;
  /** The form was saved with its files. */
  saved(): void;
  /** The start again, or the form is given up: what was uploaded and not saved goes. */
  reset(): void;
};

function createFormFiles(core: FormCore, path: string, storeOf: () => FileStore | undefined): FormFiles {
  const staged = new Map<string, FileRef>();
  let uploaded: readonly FileRef[] = [];
  let round = 0;

  const all = () => core.value(path) as readonly FileRef[];
  const kept = () => all().filter((file) => !uploaded.includes(file));

  return {
    kept,
    removeKept: (id) => core.change(path, all().filter((file) => file.id !== id)),
    upload: async ({ file, signal, onProgress }) => {
      const store = storeOf();

      if (store === undefined) {
        throw new Error('app-kit: no files\' port; give one to the AppRoot (`files`).');
      }

      const stored = await store.upload(file, {
        signal,
        onProgress: (loaded, total) => onProgress(total === 0 ? 1 : loaded / total),
      });

      staged.set(stored.id, stored);

      return stored.id;
    },
    change: (items) => {
      const next = items.flatMap((item) => staged.get(item.result ?? '') ?? []);

      // Not with each step of an upload's progress.
      if (next.length !== uploaded.length || next.some((file, index) => file !== uploaded[index])) {
        const before = kept();

        uploaded = next;
        core.change(path, [...before, ...next]);
      }
    },
    round: () => round,
    saved: () => all().forEach((file) => staged.delete(file.id)),
    reset: () => {
      const given = [...staged.values()];

      staged.clear();
      uploaded = [];
      round++;

      if (given.length > 0) {
        void storeOf()?.discard(given);
      }
    },
  };
}
