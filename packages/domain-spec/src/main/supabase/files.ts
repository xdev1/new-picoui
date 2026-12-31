import type { SupabaseClient } from '@supabase/supabase-js';

import type { FileStore, FileValue, UploadOptions } from '../api/index.js';
import type { SupabaseOptions } from './tables.js';
import { namesOf } from './tables.js';

export type { FilesOptions };
export { supabaseFiles };

type FilesOptions = SupabaseOptions & {
  /** The bucket of the contents, the one `supabaseSchema()` made. */
  readonly bucket: string;
  /** How long a file's address works, in seconds; an hour by default. */
  readonly urlLifetime?: number;
};

// biome-ignore lint/suspicious/noExplicitAny: a client's type arguments are the app's
type Client = SupabaseClient<any, any, any>;

type FileRecord = {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly size: number;
  readonly uploaded_at: string;
  readonly uploaded_by: string;
};

const HOUR = 3600;

const valueOf = (record: FileRecord): FileValue =>
  Object.freeze({
    id: record.id,
    name: record.name,
    type: record.type,
    size: Number(record.size),
    uploadedAt: Temporal.Instant.from(record.uploaded_at),
    uploadedBy: record.uploaded_by,
  });

/**
 * The files' contents in a bucket of Supabase Storage, each under its id, and what is known of each
 * in a table of the database. An address is a signed one, which works for a while.
 *
 * ```ts
 * const files = supabaseFiles(client, { bucket: 'documents' });
 * ```
 */
function supabaseFiles(client: Client, { bucket, urlLifetime = HOUR, ...options }: FilesOptions): FileStore {
  const table = () => client.from(namesOf(options).files);
  const contents = () => client.storage.from(bucket);

  const done = <T>({ data, error }: { data: T; error: { message: string } | null }, what: string): T => {
    if (error !== null) {
      throw new Error(`The files' store could not ${what}: ${error.message}`, { cause: error });
    }

    return data;
  };

  return Object.freeze({
    async stage(file: File, user: string, { signal, onProgress }: UploadOptions = {}) {
      signal?.throwIfAborted();

      const record: FileRecord = {
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type === '' ? 'application/octet-stream' : file.type,
        size: file.size,
        uploaded_at: Temporal.Now.instant().toString(),
        uploaded_by: user,
      };

      done(await contents().upload(record.id, file, { contentType: record.type }), 'take the content');
      done(await table().insert({ ...record, staged: true }), 'note the file');
      onProgress?.(1);

      return valueOf(record);
    },

    async staged(id: string, user: string | undefined) {
      const query = table().select('*').eq('id', id).eq('staged', true);
      const found = done(
        await (user === undefined ? query : query.eq('uploaded_by', user)).maybeSingle(),
        'find a file',
      );

      return found === null ? undefined : valueOf(found as FileRecord);
    },

    async keep(ids: readonly string[]) {
      if (ids.length > 0) {
        done(await table().update({ staged: false }).in('id', ids), 'keep the files');
      }
    },

    async remove(ids: readonly string[]) {
      if (ids.length > 0) {
        done(await contents().remove([...ids]), 'remove the contents');
        done(await table().delete().in('id', ids), 'remove the files');
      }
    },

    async url(id: string) {
      const { data } = await contents().createSignedUrl(id, urlLifetime);

      return data?.signedUrl;
    },
  });
}
