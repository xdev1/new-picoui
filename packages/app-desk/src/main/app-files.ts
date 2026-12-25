import type { AppFiles } from './apps.js';
import { client } from './apps.js';

export { appFilesOf, emptyAppFiles };

/** The one bucket of every app's file contents; an object's name there is `<tenant id>/<app id>/<key>`. */
const BUCKET = 'apps';

/** How many objects one request lists or removes. */
const BATCH_SIZE = 500;

/** An app's files for a tenant (`host.files`): the app names only its keys. */
function appFilesOf(tenantId: string, appId: string): AppFiles {
  const pathOf = (key: string) => {
    if (!/^[\w.-]+$/.test(key)) {
      throw new Error(`"${key}" cannot be a file's key: letters, digits, ".", "-" and "_" only.`);
    }

    return `${tenantId}/${appId}/${key}`;
  };

  return {
    async upload(key, content) {
      const { error } = await client().storage.from(BUCKET).upload(pathOf(key), content, {
        contentType: content.type || 'application/octet-stream',
      });

      if (error) {
        throw new Error(error.message);
      }
    },

    async download(key) {
      const { data, error } = await client().storage.from(BUCKET).download(pathOf(key));

      if (error) {
        throw new Error(error.message);
      }

      return data;
    },

    async remove(keys) {
      const paths = keys.map(pathOf);

      for (let start = 0; start < paths.length; start += BATCH_SIZE) {
        const { error } = await client().storage.from(BUCKET).remove(paths.slice(start, start + BATCH_SIZE));

        if (error) {
          throw new Error(error.message);
        }
      }
    },
  };
}

/** Removes every file of an app for a tenant: what an uninstalled app left. */
async function emptyAppFiles(tenantId: string, appId: string): Promise<void> {
  const folder = `${tenantId}/${appId}`;

  for (;;) {
    const { data, error } = await client().storage.from(BUCKET).list(folder, { limit: BATCH_SIZE });

    if (error) {
      throw new Error(error.message);
    }

    if (data.length === 0) {
      return;
    }

    const removed = await client().storage.from(BUCKET).remove(data.map(({ name }) => `${folder}/${name}`));

    if (removed.error) {
      throw new Error(removed.error.message);
    }
  }
}
