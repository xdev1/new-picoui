import { describe, expect, expectTypeOf, it } from 'vitest';

import { connect, defineEngine, engineFor, inMemory, memoryFiles } from '../../main/engine/index.js';
import type { FileEntry, FolderEntry, StoredFileEntry } from '../../main/file-system/index.js';
import { fileSystem } from '../../main/file-system/index.js';
import { boolean, defineDomain, defineModel, entity, file, id, partOf, text } from '../../main/index.js';
import { answer, remoteData } from '../../main/wire/index.js';

const FolderId = id('folder');
const DocumentId = id('document');

const folder = entity(FolderId, {
  fields: { name: text({ required: true }), parent: partOf(FolderId, { required: false }) },
});
const document = entity(DocumentId, {
  fields: {
    folder: partOf(FolderId, { required: false }),
    file: file({ required: true }),
    approved: boolean(),
  },
});
const domain = defineDomain({ model: defineModel([folder, document]) });

type User = { readonly id: string; readonly isGuest?: boolean };

const { allow } = engineFor<typeof domain, User>();
const isNoGuest = ({ user }: { user: User }) => user.isGuest !== true;
const engine = defineEngine({
  domain,
  access: [
    allow(folder, { read: () => true, write: isNoGuest }),
    allow(document, { read: () => true, write: isNoGuest }),
  ],
  userId: ({ id: userId }: User) => userId,
});

// The tests run in PostgreSQL where there is one, else in memory.
const storeOf = process.env['DOMAIN_SPEC_POSTGRES'] === undefined
  ? undefined
  : await (await import('../postgres/postgres-database.js')).storesOf(domain);

const timeZone = 'Europe/Berlin';

const backendOf = () =>
  storeOf === undefined
    ? inMemory(engine, { timeZone })
    : connect(engine, { store: storeOf(crypto.randomUUID()), files: memoryFiles(), timeZone });

const contentOf = (content: string, type = 'text/plain') => new File([content], 'chosen.bin', { type });

async function place() {
  const backend = backendOf();
  const data = backend.dataFor({ id: 'anna' });
  const fs = fileSystem(data, { folder, document });

  const read = async (path: string) => {
    const url = await fs.url(path);

    return url === undefined ? undefined : await (await fetch(url)).text();
  };

  await fs.createFolder('/Contracts/2027/Q1');
  await fs.createFolder('/Contracts/Old');
  await fs.createFolder('/Archive');
  await fs.write('/readme.txt', contentOf('top'));
  await fs.write('/Contracts/b.txt', contentOf('b'));
  await fs.write('/Contracts/a.pdf', contentOf('a', 'application/pdf'));
  await fs.write('/Contracts/2027/plan.pdf', contentOf('plan', 'application/pdf'));
  await fs.write('/Contracts/2027/Q1/deep.txt', contentOf('deep'));
  await fs.write('/Contracts/Old/old.pdf', contentOf('old', 'application/pdf'));

  return { backend, data, fs, read };
}

const paths = (entries: readonly FileEntry[]) => entries.map(({ path }) => path);

describe('a list', () => {
  it('has what is in a folder, the folders first', async () => {
    const { fs } = await place();

    expect(paths(await fs.list('/'))).toEqual(['/Archive', '/Contracts', '/readme.txt']);
    expect(paths(await fs.list('/Contracts'))).toEqual([
      '/Contracts/2027',
      '/Contracts/Old',
      '/Contracts/a.pdf',
      '/Contracts/b.txt',
    ]);
    expect(await fs.list('/Archive')).toEqual([]);
    expect(await fs.list('/None')).toEqual([]);
    expect(await fs.list('/readme.txt')).toEqual([]);
  });

  it('has each folder followed by what is in it', async () => {
    const { fs } = await place();
    const all = [
      '/Contracts/2027',
      '/Contracts/2027/Q1',
      '/Contracts/2027/Q1/deep.txt',
      '/Contracts/2027/plan.pdf',
      '/Contracts/Old',
      '/Contracts/Old/old.pdf',
      '/Contracts/a.pdf',
      '/Contracts/b.txt',
    ];

    expect(paths(await fs.list('/Contracts', { recursive: true }))).toEqual(all);
    expect(paths(await fs.list('/', { recursive: true }))).toEqual(['/Archive', '/Contracts', ...all, '/readme.txt']);

    const contracts = await fs.stat('/Contracts');

    expect(contracts?.kind === 'folder' && paths(await fs.list(contracts, { recursive: true }))).toEqual(all);
  });

  it('is filtered', async () => {
    const { fs } = await place();
    const files = await fs.list('/', {
      recursive: true,
      kind: 'file',
      fileFilter: ({ type, record }) => type === 'application/pdf' && record.approved !== true,
      folderFilter: ({ name }) => name !== 'Old',
    });

    expectTypeOf(files[0]).toExtend<StoredFileEntry | undefined>();
    expect(paths(files)).toEqual(['/Contracts/2027/plan.pdf', '/Contracts/a.pdf']);
    expect(paths(await fs.list('/Contracts', { kind: 'file' }))).toEqual(['/Contracts/a.pdf', '/Contracts/b.txt']);

    const folders = await fs.list('/Contracts', { recursive: true, kind: 'folder' });

    expectTypeOf(folders[0]).toExtend<FolderEntry | undefined>();
    expect(paths(folders)).toEqual(['/Contracts/2027', '/Contracts/2027/Q1', '/Contracts/Old']);
  });

  it('comes to an end where a folder is above itself', async () => {
    const { data, fs } = await place();
    const [contracts, year] = [await fs.stat('/Contracts'), await fs.stat('/Contracts/2027')];

    if (contracts?.kind !== 'folder' || year?.kind !== 'folder') {
      throw new Error('not there');
    }

    await data.update(folder, contracts.record.id, { parent: year.record.id });
    expect((await fs.list(contracts, { recursive: true })).length).toBe(8);
  });
});

describe('an entry', () => {
  it('says what a file is', async () => {
    const { fs } = await place();
    const plan = await fs.stat('/Contracts/2027/plan.pdf');

    expect(plan).toMatchObject({
      kind: 'file',
      name: 'plan.pdf',
      type: 'application/pdf',
      size: 4,
      uploadedBy: 'anna',
      path: '/Contracts/2027/plan.pdf',
    });
    expect(plan?.kind === 'file' && plan.uploadedAt).toBeInstanceOf(Temporal.Instant);
  });

  it('is found whatever its case, and not where there is none', async () => {
    const { fs } = await place();

    expect((await fs.stat('/contracts/A.PDF'))?.path).toBe('/Contracts/a.pdf');

    for (const path of ['/', '/none', '/none/a.pdf', '/readme.txt/a', '/Contracts/plan.pdf']) {
      expect(await fs.stat(path)).toBeUndefined();
      expect(await fs.url(path)).toBeUndefined();
    }

    expect(await fs.url('/Contracts')).toBeUndefined();
  });

  it('gives the path of what is in a folder', async () => {
    const { fs } = await place();
    const [contracts] = await fs.list('/', { kind: 'folder', folderFilter: ({ name }) => name === 'Contracts' });

    expect(contracts?.resolve('2028/new.pdf')).toBe('/Contracts/2028/new.pdf');

    for (const path of ['', '..', '../x', '/x', 'a//b', './a']) {
      expect(() => contracts?.resolve(path)).toThrow(RangeError);
    }
  });
});

describe('a path', () => {
  it('is a whole one', async () => {
    const { fs } = await place();

    for (const path of ['', 'Contracts', '/Contracts/', '//a', '/a/../b', '/.']) {
      await expect(fs.stat(path)).rejects.toThrow(RangeError);
      await expect(fs.list(path)).rejects.toThrow(RangeError);
      await expect(fs.createFolder(path)).rejects.toThrow(RangeError);
    }

    await expect(fs.remove('/')).rejects.toThrow(RangeError);
    await expect(fs.move('/', '/a')).resolves.toMatchObject({ ok: false });
    await expect(fs.move('/Archive', '/')).rejects.toThrow(RangeError);
    await expect(fs.write('/', contentOf('x'))).rejects.toThrow(RangeError);
    await expect(fs.createFolder('/')).rejects.toThrow(RangeError);
  });
});

describe('a change', () => {
  const unique = { ok: false, error: { kind: 'invalid', problems: [{ code: 'unique' }] } };
  const notFound = { ok: false, error: { kind: 'notFound' } };

  it('makes the folders that are missing, and none twice', async () => {
    const { fs } = await place();
    const made = await fs.createFolder('/contracts/2028/Q2');

    expect(made).toMatchObject({ ok: true, value: { kind: 'folder', path: '/Contracts/2028/Q2' } });

    const again = await fs.createFolder('/Contracts/2028/Q2');

    expect(made.ok && again.ok && again.value.record.id === made.value.record.id).toBe(true);
    expect(await fs.createFolder('/readme.txt/x')).toMatchObject(unique);
  });

  it('writes a new file, or another content', async () => {
    const { backend, data, fs, read } = await place();

    expect(await read('/Contracts/a.pdf')).toBe('a');

    const written = await fs.write('/Contracts/a.pdf', contentOf('second', 'text/plain'));

    expect(written).toMatchObject({ ok: true, value: { name: 'a.pdf', type: 'text/plain', size: 6 } });
    expect(await read('/Contracts/a.pdf')).toBe('second');

    if (written.ok) {
      await fs.move(written.value, '/a.txt');
      expect((await fs.stat(written.value))?.path).toBe('/a.txt');
      expect(await fs.write(written.value, contentOf('third'))).toMatchObject({ ok: true, value: { path: '/a.txt' } });
    }

    expect(await read('/a.txt')).toBe('third');
    expect((await data.find(document)).total).toBe(6);

    expect(await fs.write('/none/a.pdf', contentOf('x'))).toMatchObject(notFound);
    expect(await fs.write('/Contracts', contentOf('x'))).toMatchObject(unique);
    expect(await backend.sweep({ stagedFor: new Temporal.Duration() })).toBe(0);
  });

  it('moves and renames', async () => {
    const { fs, read } = await place();

    expect(await fs.move('/Contracts/a.pdf', '/b.pdf')).toMatchObject({ ok: true, value: { path: '/b.pdf' } });
    expect(await read('/b.pdf')).toBe('a');
    expect(await fs.stat('/Contracts/a.pdf')).toBeUndefined();

    expect(await fs.move('/Contracts/2027', '/Archive/Year')).toMatchObject({
      ok: true,
      value: { path: '/Archive/Year' },
    });
    expect(await read('/Archive/Year/Q1/deep.txt')).toBe('deep');

    const deep = await fs.stat('/Archive/Year/Q1/deep.txt');

    expect(await fs.move('/Archive/Year', '/Archive/YEAR')).toMatchObject({ ok: true, value: { name: 'YEAR' } });
    expect(await fs.move('/Archive/Year', '/Year')).toMatchObject({ ok: true, value: { path: '/Year' } });
    expect(deep && (await fs.stat(deep))?.path).toBe('/Year/Q1/deep.txt');
  });

  it('does not move onto another one, into itself or to nowhere', async () => {
    const { fs, read } = await place();

    expect(await fs.move('/readme.txt', '/Contracts/b.txt')).toMatchObject(unique);
    expect(await fs.move('/Archive', '/readme.txt')).toMatchObject(unique);
    expect(await read('/Contracts/b.txt')).toBe('b');
    expect(await fs.move('/Contracts', '/Contracts/2027/x')).toMatchObject({ error: { kind: 'notPossible' } });
    expect(await fs.move('/readme.txt', '/none/readme.txt')).toMatchObject(notFound);
    expect(await fs.move('/none', '/x')).toMatchObject(notFound);
  });

  it('deletes a folder with all that is in it', async () => {
    const { data, fs } = await place();
    const old = await fs.stat('/Contracts/Old');

    expect(await fs.remove('/Contracts')).toMatchObject({ ok: true });
    expect(paths(await fs.list('/', { recursive: true }))).toEqual(['/Archive', '/readme.txt']);
    expect((await data.find(document)).total).toBe(1);
    expect(await fs.remove('/Contracts')).toMatchObject(notFound);
    expect(old && await fs.remove(old)).toMatchObject(notFound);
    expect(old && await fs.stat(old)).toBeUndefined();
  });
});

it('sees what its user may see, and changes what they may change', async () => {
  const { backend, fs: all } = await place();
  const fs = fileSystem(backend.dataFor({ id: 'guest', isGuest: true }), { folder, document });

  expect(paths(await fs.list('/', { recursive: true, kind: 'file' }))).toEqual(paths(
    await all.list('/', { recursive: true, kind: 'file' }),
  ));
  expect(await fs.createFolder('/x')).toMatchObject({ error: { kind: 'forbidden' } });
  expect(await fs.write('/x.txt', contentOf('x'))).toMatchObject({ error: { kind: 'forbidden' } });
  expect(await fs.remove('/readme.txt')).toMatchObject({ error: { kind: 'forbidden' } });
});

it('reads the same from a backend elsewhere', async () => {
  const { data, fs } = await place();
  const remote = remoteData(
    domain,
    async (request) => JSON.parse(JSON.stringify(await answer(data, JSON.parse(JSON.stringify(request))))),
  );
  const there = fileSystem(remote, { folder, document });

  expect(paths(await there.list('/', { recursive: true }))).toEqual(paths(await fs.list('/', { recursive: true })));
});

it('takes entities that are folders and files only', () => {
  const data = backendOf().dataFor({ id: 'anna' });

  // @ts-expect-error A document has no name and no parent.
  expect(() => fileSystem(data, { folder: document, document })).toThrow('"document.parent"');

  const ShelfId = id('shelf');
  const shelf = entity(ShelfId, { fields: { name: text({ required: true }), parent: partOf(FolderId) } });

  expect(() => fileSystem(data as never, { folder: shelf, document })).toThrow('"shelf.parent"');
});
