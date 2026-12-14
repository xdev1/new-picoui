import { bytesOf, compressed } from './data.js';
import type { ArchiveData } from './types.js';

export { createGzip };

/**
 * One file compressed with gzip (a `.gz`), as a `Blob` (`application/gzip`), by the browser
 * (`CompressionStream('gzip')`). gzip holds one file and no name: several files are a TAR first (`createTar()` with
 * `gzip`).
 */
async function createGzip(data: ArchiveData): Promise<Blob> {
  return new Blob([await compressed(await bytesOf(data), 'gzip')], { type: 'application/gzip' });
}
