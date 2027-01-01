import type { AddressedFile, FileStore, UploadOptions } from '../api/index.js';
import { checkedFileId, checkedTenant } from '../engine/checked-id.js';
import { contentTypeOf, dispositionOf } from '../serving/file-headers.js';
import type { S3Files, S3FilesOptions } from './api.js';
import { encoded, signedHeaders, signedUrl } from './signature.js';

export { s3Files };

const MAX_LIFETIME = 7 * 24 * 60 * 60;

// How often a request is made where the storage is busy or not reached, and the first pause.
const TRIES = 3;
const PAUSE = 200;

// How many files are deleted at once.
const DELETES_AT_ONCE = 10;

type Sent = { readonly body?: Blob; readonly signal?: AbortSignal | undefined };

/**
 * The contents of files in a bucket of S3, or of a storage with its interface, each tenant's under
 * its own name. A browser gets them from the storage itself, by an address that works for a while.
 *
 * ```ts
 * const files = s3Files({
 *   endpoint: 'https://s3.eu-central-1.amazonaws.com',
 *   region: 'eu-central-1',
 *   bucket: 'app-files',
 *   credentials: { accessKeyId, secretAccessKey },
 * });
 *
 * const backendOf = (tenant: string) =>
 *   connect(engine, { store: storeOf(tenant), files: files.storeOf(tenant), timeZone });
 * ```
 *
 * A file is sent as one request: the storage takes at most 5 GB so, and its progress is only told
 * at the end. Larger files and a real progress need S3's multipart upload, which is left out to
 * keep this small and without a library. Amazon's has it (`@aws-sdk/lib-storage`, Apache License
 * 2.0), for a `FileStore` of the app's own.
 */
function s3Files({
  endpoint,
  region,
  bucket,
  credentials,
  urlLifetime = Temporal.Duration.from({ hours: 1 }),
  clock = Temporal.Now.instant,
}: S3FilesOptions): S3Files {
  const base = new URL(endpoint);
  const lifetime = Math.floor(urlLifetime.total({ unit: 'seconds', relativeTo: clock().toZonedDateTimeISO('UTC') }));

  if (lifetime < 1 || lifetime > MAX_LIFETIME) {
    throw new RangeError('An address works for a second at least and seven days at most: `urlLifetime`.');
  }

  const urlOf = (tenant: string, id: string) =>
    new URL(
      [base.pathname.replace(/\/$/, ''), encoded(bucket), checkedTenant(tenant), checkedFileId(id)].join('/'),
      base,
    );

  const signing = async () => ({
    region,
    credentials: typeof credentials === 'function' ? await credentials() : credentials,
    now: clock(),
  });

  const send = async (method: string, url: URL, { body, signal }: Sent, tries = TRIES): Promise<Response> => {
    const again = async () => {
      await new Promise((resolve) => setTimeout(resolve, PAUSE * 2 ** (TRIES - tries)));
      signal?.throwIfAborted();

      return send(method, url, { ...(body && { body }), signal }, tries - 1);
    };

    signal?.throwIfAborted();

    // Kept as plain bytes: also who reaches it in another way is shown no page.
    const headers = await signedHeaders(
      method,
      url,
      body === undefined ? {} : { 'content-type': 'application/octet-stream' },
      await signing(),
    );
    let response: Response;

    try {
      // A redirect is another region's: the signature would be wrong there.
      response = await fetch(url, { method, headers, redirect: 'manual', signal: signal ?? null, body: body ?? null });
    } catch (error) {
      signal?.throwIfAborted();

      if (tries > 1) {
        return again();
      }

      throw new Error('The storage of the files is not reached.', { cause: error });
    }

    if (tries > 1 && (response.status >= 500 || response.status === 429)) {
      await response.body?.cancel();

      return again();
    }

    return response;
  };

  // The answer's status, where it is one of those; what the storage says otherwise is thrown.
  const done = async (response: Response, what: string, ...expected: readonly number[]): Promise<number> => {
    const { status } = response;

    if (response.ok || expected.includes(status)) {
      await response.body?.cancel();

      return status;
    }

    const code = /<Code>([^<]+)<\/Code>/.exec(await response.text())?.[1];

    throw new Error(`The storage of the files does not ${what}: ${status}${code === undefined ? '' : ` ${code}`}.`);
  };

  const storeOf = (tenant: string): FileStore => {
    checkedTenant(tenant);

    return Object.freeze({
      async put(id: string, file: File, { signal, onProgress }: UploadOptions = {}) {
        await done(await send('PUT', urlOf(tenant, id), { body: file, signal }), 'take a content');
        onProgress?.(1);
      },

      async remove(ids: readonly string[]) {
        for (let index = 0; index < ids.length; index += DELETES_AT_ONCE) {
          await Promise.all(
            ids.slice(index, index + DELETES_AT_ONCE).map(async (id) =>
              done(await send('DELETE', urlOf(tenant, id), {}), 'delete a content', 404)
            ),
          );
        }
      },

      async url(file: AddressedFile) {
        const url = urlOf(tenant, file.id);

        if (await done(await send('HEAD', url, {}), 'say whether a content is there', 404) === 404) {
          return undefined;
        }

        return signedUrl(
          url,
          { 'response-content-type': contentTypeOf(file), 'response-content-disposition': dispositionOf(file) },
          lifetime,
          await signing(),
        );
      },
    });
  };

  return Object.freeze({ storeOf });
}
