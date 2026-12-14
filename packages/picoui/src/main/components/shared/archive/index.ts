// A copy of `@local/archive` (no dependency): archives made in the browser, internal (the upload manager's downloads).

import { createGzip } from './create-gzip.js';
import { createTar } from './create-tar.js';
import { createZip } from './create-zip.js';

export type * from './types.js';
export { createGzip, createTar, createZip };
