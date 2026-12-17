import { describe, expect, it } from 'vitest';

import type { ArchiveEntry } from '../../../../main/components/shared/archive/index.js';
import { createTar } from '../../../../main/components/shared/archive/index.js';
import { readTar } from './read-tar.js';

describe('createTar', () => {
  it('packs every kind of data, as a tar tool reads it back', async () => {
    const tar = await createTar([
      { name: 'text.txt', data: 'Hello' },
      { name: 'bytes.bin', data: new Uint8Array([1, 2, 3]) },
      { name: 'buffer.bin', data: new Uint8Array([4, 5]).buffer },
      { name: 'notes/blob.txt', data: new Blob(['x'.repeat(512)]) },
    ]);
    const entries = await readTar(tar);

    expect(tar.type).toBe('application/x-tar');
    expect(entries.map((entry) => entry.name)).toEqual(['text.txt', 'bytes.bin', 'buffer.bin', 'notes/blob.txt']);
    expect(entries[0]?.text).toBe('Hello');
    expect([...(entries[1]?.bytes ?? [])]).toEqual([1, 2, 3]);
    expect([...(entries[2]?.bytes ?? [])]).toEqual([4, 5]);
    expect(entries[3]?.text).toBe('x'.repeat(512));
    expect(entries.every((entry) => entry.mode === 0o644)).toBe(true);
  });

  it('keeps a name that is not ASCII or longer than 100 bytes in a pax header', async () => {
    const long = `${'folder/'.repeat(20)}file.txt`;
    const entries = await readTar(
      await createTar([{ name: 'notes/Übersicht.txt', data: 'Grüße' }, { name: long, data: 'long' }]),
    );

    expect(entries.map((entry) => entry.name)).toEqual(['notes/Übersicht.txt', long]);
    expect(entries[0]?.text).toBe('Grüße');
  });

  it('gzips when asked', async () => {
    const tar = await createTar([{ name: 'a.txt', data: 'a'.repeat(10_000) }], { gzip: true });

    expect(tar.type).toBe('application/gzip');
    expect(tar.size).toBeLessThan(1000);
    expect((await readTar(tar))[0]?.text).toBe('a'.repeat(10_000));
  });

  it('writes the date of each file, to the second', async () => {
    const date = new Date(2026, 11, 11, 15, 42, 37, 500);
    const [entry] = await readTar(await createTar([{ name: 'a.txt', data: 'a', date }]));

    expect(entry?.seconds).toBe(Math.floor(date.getTime() / 1000));
  });

  it('takes the files from an async iterable, one by one', async () => {
    const loaded: string[] = [];

    async function* files(): AsyncGenerator<ArchiveEntry> {
      for (const name of ['a.txt', 'b.txt']) {
        loaded.push(name);
        yield { name, data: name };
      }
    }

    const entries = await readTar(await createTar(files()));

    expect(loaded).toEqual(['a.txt', 'b.txt']);
    expect(entries.map((entry) => entry.text)).toEqual(['a.txt', 'b.txt']);
  });

  it('makes an empty TAR of no files', async () => {
    const tar = await createTar([]);

    expect(tar.size).toBe(1024);
    expect(await readTar(tar)).toEqual([]);
  });

  it('refuses a file without a name', async () => {
    await expect(createTar([{ name: '', data: 'x' }])).rejects.toThrow(RangeError);
  });
});
