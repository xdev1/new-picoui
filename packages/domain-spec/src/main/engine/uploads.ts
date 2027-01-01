import type { FileValue, StoreTest, StoreValue } from '../api/index.js';
import type { Moment } from './plan.js';
import type { Row, Rows } from './rows.js';
import type { UploadState } from './system.js';
import { UPLOAD, uploadStates } from './system.js';
import { compare, constant } from './tests.js';

export { Uploads };

const state: StoreValue = { kind: 'field', path: ['state'], type: { rank: uploadStates }, many: false };
const uploadedAt: StoreValue = { kind: 'field', path: ['uploadedAt'], type: 'instant', many: false };

const isIn = (wanted: UploadState): StoreTest => compare(state, 'equals', constant([wanted]));

const fileOf = ({ id, values: { state: _, ...values } }: Row): FileValue =>
  Object.freeze({ id, ...values }) as unknown as FileValue;

/**
 * The uploaded files of one transaction, a row each: what became of a file is saved with the change
 * that decides it, or not at all. The contents are the file store's.
 */
class Uploads {
  /** The files whose contents are to go once this is saved. */
  readonly dropped = new Set<string>();
  readonly #rows: Rows;

  constructor(rows: Rows) {
    this.#rows = rows;
  }

  /** Notes a file that no record has yet. */
  async stage(
    id: string,
    { name, type, size }: File,
    by: string,
    { now }: Moment,
    position: number,
  ): Promise<FileValue> {
    const row: Row = {
      id,
      version: crypto.randomUUID(),
      position,
      values: {
        name,
        type: type === '' ? 'application/octet-stream' : type,
        size,
        uploadedAt: now,
        uploadedBy: by,
        state: 'staged',
      },
    };

    await this.#rows.put(UPLOAD, [row]);

    return fileOf(row);
  }

  /** What no record has yet: the user's own, or, for the engine's own code, anybody's. */
  async staged(id: string, by: { readonly userId: string | undefined } | undefined): Promise<FileValue | undefined> {
    const row = await this.#rows.get(UPLOAD, id);

    return row?.values['state'] !== 'staged' || (by !== undefined && row.values['uploadedBy'] !== by.userId)
      ? undefined
      : fileOf(row);
  }

  /** A record has it now. */
  async keep(id: string): Promise<void> {
    await this.#become([id], 'kept');
  }

  /** No record has them any more, or they were given up. */
  async drop(ids: readonly string[]): Promise<void> {
    for (const { id } of await this.#become(ids, 'dropped')) {
      this.dropped.add(id);
    }
  }

  /** Gives up what was staged before a time. */
  async dropStaged(before: Temporal.Instant): Promise<void> {
    const { rows } = await this.#rows.rows({
      entity: UPLOAD,
      where: { kind: 'and', tests: [isIn('staged'), compare(uploadedAt, 'under', constant([String(before)]))] },
    });

    await this.drop(rows.map(({ row }) => row.id));
  }

  /** All files whose contents are still to go. */
  async leftOver(): Promise<readonly string[]> {
    return (await this.#rows.rows({ entity: UPLOAD, where: isIn('dropped') })).rows.map(({ row }) => row.id);
  }

  /** Forgets files whose contents are gone. */
  async forget(ids: readonly string[]): Promise<void> {
    await this.#rows.delete(UPLOAD, ids);
  }

  // Gives those that are there: a file of a first record was never uploaded.
  async #become(ids: readonly string[], next: UploadState): Promise<readonly Row[]> {
    const rows = [...(await this.#rows.byIds(UPLOAD, ids)).values()].map(({ row }) => ({
      ...row,
      version: crypto.randomUUID(),
      values: { ...row.values, state: next },
    }));

    await this.#rows.put(UPLOAD, rows);

    return rows;
  }
}
