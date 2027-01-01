import type { FileStore, FileStoresByTenant } from '../api/index.js';
import { expectSame } from './store-contract.js';

export { fileStoreContract };

type Options = {
  /** What a browser gets at an address: `fetch` by default; for one that the app's server answers. */
  readonly open?: (url: string) => Promise<Response>;
};

// More than one part of a stream.
const LARGE_SIZE = 300_000;

const fileOf = (content: BlobPart) => new File([content], 'plan.txt', { type: 'text/plain' });

/**
 * Checks a file store against what the engine asks of one. Throws what it finds wrong first; for
 * the tests of a file store.
 *
 * ```ts
 * await fileStoreContract(() => () => memoryFiles());
 * ```
 *
 * `make` gives the file stores of an empty place, one for each tenant it is asked for.
 */
async function fileStoreContract(
  make: () => FileStoresByTenant | Promise<FileStoresByTenant>,
  { open = fetch }: Options = {},
): Promise<void> {
  const storeOf = await make();
  const [one, two] = [storeOf('one'), storeOf('two')];

  const urlOf = (store: FileStore, id: string) => store.url({ id, name: 'plan.txt', type: 'text/plain' });
  const contentOf = async (store: FileStore, id: string) => {
    const url = await urlOf(store, id);

    return url === undefined ? 'none' : await (await open(url)).text();
  };

  expectSame(await contentOf(one, 'f1'), 'none', 'a file without content has no address');

  await one.put('f1', fileOf('first'));
  expectSame(await contentOf(one, 'f1'), 'first', 'an address leads to the content');
  expectSame(await contentOf(two, 'f1'), 'none', 'a tenant has no file of another one');

  await two.put('f1', fileOf('second'));
  expectSame(await contentOf(two, 'f1'), 'second', 'a tenant has its own file of an id');
  expectSame(await contentOf(one, 'f1'), 'first', 'a tenant keeps its file, whatever another one puts');

  await two.remove(['f1', 'unknown']);
  await two.remove(['f1']);
  await two.remove([]);
  expectSame(await contentOf(two, 'f1'), 'none', 'a removed file is gone, and one that is not there no error');
  expectSame(await contentOf(one, 'f1'), 'first', 'a tenant removes no file of another one');

  await one.put('f1', fileOf('third'));
  expectSame(await contentOf(one, 'f1'), 'third', 'a content takes the place of the one before');

  const large = 'x'.repeat(LARGE_SIZE);
  const fractions: number[] = [];

  await one.put('large', fileOf(large), { onProgress: (fraction) => fractions.push(fraction) });
  await one.put('empty', fileOf(''));
  expectSame((await contentOf(one, 'large')) === large, true, 'a large content is kept whole');
  expectSame(await contentOf(one, 'empty'), '', 'a file may be empty');
  expectSame(fractions.at(-1), 1, 'the progress ends with 1');
  expectSame(fractions, fractions.toSorted((a, b) => a - b), 'the progress only grows');

  const reason = new Error('given up');
  const thrown = await one
    .put('aborted', fileOf(large), { signal: AbortSignal.abort(reason) })
    .catch((error: unknown) => error);

  expectSame(thrown === reason, true, 'an aborted upload throws its signal\'s reason');
  expectSame(await contentOf(one, 'aborted'), 'none', 'nothing is kept of an aborted upload');
}
