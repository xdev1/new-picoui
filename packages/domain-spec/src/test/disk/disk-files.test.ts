import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

import { diskFiles } from '../../main/disk/index.js';
import { connect, fileStoreContract, memoryFiles, memoryStore } from '../../main/engine/index.js';
import { board, document, domain, meeting } from '../board-manager.js';
import { admin, anna, engine, times } from '../engine/board-manager-engine.js';

const folders: string[] = [];
const secret = 'a secret of the tests, 32 characters or more';

async function place(options: Partial<Parameters<typeof diskFiles>[0]> = {}) {
  const folder = await mkdtemp(join(tmpdir(), 'domain-spec-'));
  const files = diskFiles({ folder, url: '/files', secret, ...options });

  folders.push(folder);

  return {
    folder,
    files,
    open: (url = '', init?: RequestInit) => files.serve(new Request(new URL(url, 'https://app.example'), init)),
  };
}

const plan = { id: 'f1', name: 'plan.pdf', type: 'application/pdf' };

afterAll(async () => {
  for (const folder of folders) {
    await rm(folder, { recursive: true });
  }
});

describe('a file store', () => {
  it('in memory keeps the contract', async () => {
    await fileStoreContract(() => () => memoryFiles());
  });

  it('on the disk keeps the contract', async () => {
    const { files, open } = await place();

    await fileStoreContract(() => files.storeOf, { open });
  });

  it('whose tenants share their files does not', async () => {
    const shared = memoryFiles();

    await expect(fileStoreContract(() => () => shared)).rejects.toThrow('a tenant has no file of another one');
  });
});

describe('the files on the disk', () => {
  it('are downloads by their name of now, and shown only where nothing runs', async () => {
    const { files, open } = await place();
    const store = files.storeOf('acme');

    await store.put('f1', new File(['x'], 'old.pdf'));

    const headersOf = async (name: string, type: string) => {
      const { headers } = await open(await store.url({ id: 'f1', name, type }));

      return [headers.get('Content-Type'), headers.get('Content-Disposition')];
    };

    expect(await headersOf('plan.pdf', 'application/pdf')).toEqual([
      'application/pdf',
      'inline; filename="plan.pdf"; filename*=UTF-8\'\'plan.pdf',
    ]);
    expect(await headersOf('Pläne "1"\r\n.html', 'text/html')).toEqual([
      'text/html',
      'attachment; filename="Pl_ne _1___.html"; filename*=UTF-8\'\'Pl%C3%A4ne%20%221%22%0D%0A.html',
    ]);
    expect((await headersOf('a.svg', 'image/svg+xml'))[1]).toMatch(/^attachment/);
    expect(await headersOf('half \uD800', 'text/html\r\nX: y')).toMatchObject(['application/octet-stream', /^attach/]);
  });

  it('are at no address that is changed, too old or of another secret', async () => {
    let now = Temporal.Instant.from('2027-01-10T08:00:00Z');
    const { folder, files, open } = await place({ clock: () => now });
    const store = files.storeOf('acme');

    await store.put('f1', new File(['x'], 'plan.pdf'));
    await files.storeOf('zeta').put('f1', new File(['secret'], 'plan.pdf'));

    const url = await store.url(plan) ?? '';
    const other = diskFiles({ folder, url: '/files', secret: `${secret}!`, clock: () => now });

    expect((await open(url)).status).toBe(200);
    expect((await open(url.replace('acme', 'zeta'))).status).toBe(403);
    expect((await open(url.replace('application%2Fpdf', 'text%2Fplain'))).status).toBe(403);
    expect((await open(url.replace(/until=\d/, 'until=9'))).status).toBe(403);
    expect((await open(url.replace(/signature=.*/, ''))).status).toBe(403);
    expect((await open('/files')).status).toBe(403);
    expect((await open(await other.storeOf('acme').url(plan))).status).toBe(403);
    expect((await open(url, { method: 'POST' })).status).toBe(405);

    now = now.add({ minutes: 59 });
    expect((await open(url)).headers.get('Cache-Control')).toBe('private, max-age=60');
    now = now.add({ minutes: 2 });
    expect((await open(url)).status).toBe(403);
  });

  it('are gone at an address that was given before', async () => {
    const { files, open } = await place();
    const store = files.storeOf('acme');

    await store.put('f1', new File(['x'], 'plan.pdf'));

    const url = await store.url(plan);

    await store.remove(['f1']);
    expect((await open(url)).status).toBe(404);
  });

  it('are given in parts', async () => {
    const { files, open } = await place();
    const store = files.storeOf('acme');

    await store.put('f1', new File(['0123456789'], 'plan.pdf'));

    const url = await store.url(plan);
    const part = async (range: string) => {
      const response = await open(url, { headers: { Range: range } });

      return [response.status, response.headers.get('Content-Range'), await response.text()];
    };

    expect(await part('bytes=2-4')).toEqual([206, 'bytes 2-4/10', '234']);
    expect(await part('bytes=7-')).toEqual([206, 'bytes 7-9/10', '789']);
    expect(await part('bytes=-3')).toEqual([206, 'bytes 7-9/10', '789']);
    expect(await part('bytes=8-99')).toEqual([206, 'bytes 8-9/10', '89']);
    expect(await part('bytes=10-')).toEqual([416, 'bytes */10', '']);
    expect(await part('bytes=-0')).toEqual([416, 'bytes */10', '']);
    expect(await part('bytes=4-2')).toEqual([200, null, '0123456789']);
    expect(await part('bytes=0-1,3-4')).toEqual([200, null, '0123456789']);

    const head = await open(url, { method: 'HEAD' });

    expect([head.headers.get('Content-Length'), await head.text()]).toEqual(['10', '']);
  });

  it('leave nothing of an upload that was given up, or that a server did not end', async () => {
    const { folder, files } = await place();
    const store = files.storeOf('acme');
    const controller = new AbortController();
    const large = new File(['x'.repeat(1_000_000)], 'large.txt');

    await store.put('kept', new File(['x'], 'x.txt'));
    await expect(
      store.put('f1', large, { signal: controller.signal, onProgress: () => controller.abort(new Error('given up')) }),
    ).rejects.toThrow('given up');
    expect(await readdir(join(folder, 'acme'))).toEqual(['kept']);

    await writeFile(join(folder, 'acme', 'f2~'), 'half');
    await store.remove(['f2']);
    expect(await readdir(join(folder, 'acme'))).toEqual(['kept']);
  });

  it('need a secret that nobody guesses, a time and a tenant', async () => {
    const { files } = await place();

    await expect(place({ secret: 'short' })).rejects.toThrow(RangeError);
    await expect(place({ urlLifetime: new Temporal.Duration() })).rejects.toThrow(RangeError);
    expect(() => files.storeOf('')).toThrow(RangeError);
  });

  it('are in the folder of their tenant, whatever is asked for', async () => {
    const { folder, files } = await place();

    await files.storeOf('acme.com').put('f1', new File(['x'], 'x.txt'));
    expect(await readdir(join(folder, 'acme.com'))).toEqual(['f1']);

    for (const name of ['.', '..', '../f1', 'a/b', 'a\\b', 'A', 'a.', '.a', 'a b', 'ä', 'a\n', 'x'.repeat(65)]) {
      expect(() => files.storeOf(name)).toThrow(RangeError);
      await expect(files.storeOf('acme').put(name, new File(['x'], 'x.txt'))).rejects.toThrow(RangeError);
    }

    expect(await readdir(folder)).toEqual(['acme.com']);
  });

  it('are those of an engine, for who may read the record', async () => {
    const { files, open } = await place();
    const backend = connect(engine, {
      store: memoryStore(domain.model),
      files: files.storeOf('acme'),
      ...times,
    });
    const data = backend.dataFor(admin);
    const made = await data.create(board, { name: 'Board' });
    const start = Temporal.PlainDateTime.from('2027-04-01T09:00');
    const held = made.ok ? await data.create(meeting, { board: made.value.id, title: 'M', start }) : undefined;
    const file = await data.upload(new File(['hello'], 'hello.txt', { type: 'text/plain' }));
    const created = held?.ok
      ? await data.create(document, { meeting: held.value.id, file })
      : undefined;
    const id = created?.ok ? created.value.id : (undefined as never);
    const response = await open(await data.fileUrl(document, id, 'file'));

    expect(await response.text()).toBe('hello');
    expect(response.headers.get('Content-Disposition')).toContain('filename="hello.txt"');
    expect(await backend.dataFor(anna).fileUrl(document, id, 'file')).toBeUndefined();

    await data.remove(document, [id]);
    expect(await files.storeOf('acme').url(file)).toBeUndefined();
  });
});
