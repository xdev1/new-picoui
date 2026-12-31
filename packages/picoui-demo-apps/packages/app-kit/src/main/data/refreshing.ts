import type { Data, WriteResult } from 'domain-spec';

import type { DataCache } from './data-cache.js';

export { refreshing };

/** The data whose changes are each followed by a refresh of what the views show. */
function refreshing(data: Data, { refresh }: DataCache): Data {
  const followed =
    <A extends readonly never[], R>(write: (...args: A) => Promise<WriteResult<R>>) => async (...args: A) => {
      const result = await write(...args);

      // Only wrong values say nothing new of the records.
      if (result.ok || result.error.kind !== 'invalid') {
        await refresh();
      }

      return result;
    };

  return {
    ...data,
    create: followed(data.create as never),
    update: followed(data.update as never),
    remove: followed(data.remove as never),
    move: followed(data.move as never),
    run: followed(data.run as never),
  } as Data;
}
