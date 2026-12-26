import type { SupabaseClient } from '@supabase/supabase-js';

import type { FilesPort } from '../../ports.js';
import { voidOf } from './client.js';

export { emptyAppFiles, filesOf };

/** The one bucket of every app's file contents; an object's name there is `<tenant id>/<app id>/<key>`. */
const BUCKET = 'apps';

/** How many objects one request lists or removes. */
const BATCH_SIZE = 500;

/** The apps' file contents in Supabase Storage. */
function filesOf(client: SupabaseClient): FilesPort {
  const pathOf = (tenantId: string, appId: string, key: string) => `${tenantId}/${appId}/${key}`;

  return {
    async upload(tenantId, appId, key, content) {
      voidOf(
        await client.storage.from(BUCKET).upload(pathOf(tenantId, appId, key), content, {
          contentType: content.type || 'application/octet-stream',
        }),
      );
    },

    async download(tenantId, appId, key) {
      const { data, error } = await client.storage.from(BUCKET).download(pathOf(tenantId, appId, key));

      if (error) {
        throw new Error(error.message);
      }

      return data;
    },

    async remove(tenantId, appId, keys) {
      const paths = keys.map((key) => pathOf(tenantId, appId, key));

      for (let start = 0; start < paths.length; start += BATCH_SIZE) {
        voidOf(await client.storage.from(BUCKET).remove(paths.slice(start, start + BATCH_SIZE)));
      }
    },
  };
}

/** Removes every file of an app for a tenant: what an uninstalled app left. */
async function emptyAppFiles(client: SupabaseClient, tenantId: string, appId: string): Promise<void> {
  const folder = `${tenantId}/${appId}`;

  for (;;) {
    const { data, error } = await client.storage.from(BUCKET).list(folder, { limit: BATCH_SIZE });

    if (error) {
      throw new Error(error.message);
    }

    if (data.length === 0) {
      return;
    }

    voidOf(await client.storage.from(BUCKET).remove(data.map(({ name }) => `${folder}/${name}`)));
  }
}
