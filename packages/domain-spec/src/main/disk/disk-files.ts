import type { FileHandle } from 'node:fs/promises';
import { mkdir, open, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';

import type { AddressedFile, FileStore, UploadOptions } from '../api/index.js';
import { checkedFileId, checkedTenant } from '../engine/checked-id.js';
import type { Content } from '../serving/serve-file.js';
import { serveFile } from '../serving/serve-file.js';
import { SignedAddresses } from '../serving/signed-addresses.js';
import type { DiskFiles, DiskFilesOptions } from './api.js';

export { diskFiles };

/**
 * The contents of files in a folder of the server, a folder in it for each tenant.
 *
 * ```ts
 * const files = diskFiles({ folder: '/var/lib/app/files', url: '/files', secret });
 *
 * const backendOf = (tenant: string) =>
 *   connect(engine, { store: storeOf(tenant), files: files.storeOf(tenant), timeZone });
 *
 * // In the app's server, the route `/files`:
 * const response = await files.serve(request);
 * ```
 *
 * Several servers need the same folder (a shared disk) and the same secret.
 */
function diskFiles({ folder, ...options }: DiskFilesOptions): DiskFiles {
  const addresses = new SignedAddresses(options);
  const pathOf = (tenant: string, id: string) => join(folder, checkedTenant(tenant), checkedFileId(id));

  const storeOf = (tenant: string): FileStore => {
    checkedTenant(tenant);

    return Object.freeze({
      async put(id: string, file: File, { signal, onProgress }: UploadOptions = {}) {
        signal?.throwIfAborted();

        const path = pathOf(tenant, id);
        const part = partOf(path);

        await mkdir(join(folder, tenant), { recursive: true });

        try {
          await write(part, file, { ...(signal && { signal }), ...(onProgress && { onProgress }) });
          // Whole at once: nobody finds half of it under its name.
          await rename(part, path);
        } catch (error) {
          await rm(part, { force: true });

          throw error;
        }
      },

      async remove(ids: readonly string[]) {
        for (const id of ids) {
          const path = pathOf(tenant, id);

          await rm(path, { force: true });
          // What a server that stopped during an upload left.
          await rm(partOf(path), { force: true });
        }
      },

      async url(file: AddressedFile) {
        const found = await ifThere(stat(pathOf(tenant, file.id)));

        return found && addresses.of(tenant, file);
      },
    });
  };

  return Object.freeze({
    storeOf,
    serve: (request: Request) =>
      serveFile(request, addresses, async (tenant, id) => {
        const handle = await ifThere(open(pathOf(tenant, id)));

        return handle && contentOf(handle);
      }),
  });
}

// No content has such a name: no id has this sign.
const partOf = (path: string) => `${path}~`;

async function write(path: string, file: File, { signal, onProgress }: UploadOptions): Promise<void> {
  const handle = await open(path, 'w');

  try {
    let written = 0;

    for await (const chunk of file.stream()) {
      signal?.throwIfAborted();
      await handle.writeFile(chunk);
      written += chunk.byteLength;
      onProgress?.(written / file.size);
    }

    signal?.throwIfAborted();
    // On the disk before a record has it, also when the power fails.
    await handle.sync();

    if (written === 0) {
      onProgress?.(1);
    }
  } finally {
    await handle.close();
  }
}

async function contentOf(handle: FileHandle): Promise<Content> {
  const { size } = await handle.stat();

  return {
    size,
    // The stream closes the file at its end, and when the browser goes away.
    stream: (range) => Readable.toWeb(handle.createReadStream(range)) as ReadableStream<Uint8Array<ArrayBuffer>>,
    close: () => handle.close(),
  };
}

async function ifThere<T>(found: Promise<T>): Promise<T | undefined> {
  try {
    return await found;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined;
    }

    throw error;
  }
}
