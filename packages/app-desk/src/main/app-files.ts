import type { AppFiles } from './apps.js';
import { backend } from './backend.js';

export { appFilesOf };

/** An app's files for a tenant (`host.files`): the app names only its keys. */
function appFilesOf(tenantId: string, appId: string): AppFiles {
  const checked = (key: string) => {
    if (!/^[\w.-]+$/.test(key)) {
      throw new Error(`"${key}" cannot be a file's key: letters, digits, ".", "-" and "_" only.`);
    }

    return key;
  };

  return {
    upload: async (key, content) => backend().files.upload(tenantId, appId, checked(key), content),
    download: async (key) => backend().files.download(tenantId, appId, checked(key)),
    remove: async (keys) => backend().files.remove(tenantId, appId, keys.map(checked)),
  };
}
