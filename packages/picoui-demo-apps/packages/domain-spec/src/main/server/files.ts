import type { FileValue, UploadOptions } from '../api/index.js';

export { FileContents };

type Upload = { readonly value: FileValue; readonly user: string };

/** The contents of files in memory. An uploaded one is staged until a record is saved with it. */
class FileContents {
  readonly #contents = new Map<string, Blob>();
  readonly #urls = new Map<string, string>();
  readonly #staged = new Map<string, Upload>();

  async upload(file: File, user: string, { signal, onProgress }: UploadOptions = {}): Promise<FileValue> {
    signal?.throwIfAborted();
    onProgress?.(1);

    const value = Object.freeze({
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type === '' ? 'application/octet-stream' : file.type,
      size: file.size,
      uploadedAt: Temporal.Now.instant(),
      uploadedBy: user,
    });

    this.#contents.set(value.id, file);
    this.#staged.set(value.id, { value, user });

    return value;
  }

  /** What a user uploaded and no record has yet. */
  staged(id: string, user: string | undefined): FileValue | undefined {
    const upload = this.#staged.get(id);

    return upload === undefined || (user !== undefined && upload.user !== user) ? undefined : upload.value;
  }

  /** A record has them now. */
  keep(ids: readonly string[]): void {
    for (const id of ids) {
      this.#staged.delete(id);
    }
  }

  discard(ids: readonly string[], user: string): void {
    this.remove(ids.filter((id) => this.staged(id, user) !== undefined));
  }

  remove(ids: readonly string[]): void {
    for (const id of ids) {
      const url = this.#urls.get(id);

      if (url !== undefined) {
        URL.revokeObjectURL(url);
      }

      this.#urls.delete(id);
      this.#contents.delete(id);
      this.#staged.delete(id);
    }
  }

  /** `undefined` for a file whose content was never uploaded (a first record's). */
  url(id: string): string | undefined {
    const content = this.#contents.get(id);

    return content && this.#urls.getOrInsertComputed(id, () => URL.createObjectURL(content));
  }
}
