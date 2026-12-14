import { describe, expect, it } from 'vitest';

import { dosDateTime } from '../../../../main/components/shared/archive/dos-date-time.js';
import type { ArchiveEntry } from '../../../../main/components/shared/archive/index.js';
import { createZip } from '../../../../main/components/shared/archive/index.js';
import { readZip } from './read-zip.js';

const TEXT = 'The same line again. '.repeat(200);

// Bytes that do not compress (a fixed pseudo-random sequence).
function noise(length: number): Uint8Array {
  let seed = 7;

  return Uint8Array.from({ length }, () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) >>> 16) & 0xff);
}

describe('createZip', () => {
  it('packs every kind of data, the names in UTF-8, as an unzip tool reads it back', async () => {
    const zip = await createZip([
      { name: 'text.txt', data: 'Hello' },
      { name: 'bytes.bin', data: new Uint8Array([1, 2, 3]) },
      { name: 'buffer.bin', data: new Uint8Array([4, 5]).buffer },
      { name: 'notes/Übersicht.txt', data: new Blob(['Grüße']) },
    ]);
    const entries = await readZip(zip);

    expect(zip.type).toBe('application/zip');
    expect(entries.map((entry) => entry.name)).toEqual(['text.txt', 'bytes.bin', 'buffer.bin', 'notes/Übersicht.txt']);
    expect(entries[0]?.text).toBe('Hello');
    expect([...(entries[1]?.bytes ?? [])]).toEqual([1, 2, 3]);
    expect([...(entries[2]?.bytes ?? [])]).toEqual([4, 5]);
    expect(entries[3]?.text).toBe('Grüße');
    expect(entries.every((entry) => entry.flags === 0x0800)).toBe(true);
  });

  it('compresses only what gets smaller by default', async () => {
    const [text, random] = await readZip(
      await createZip([{ name: 'text.txt', data: TEXT }, { name: 'random.bin', data: noise(4096) }]),
    );

    expect(text?.method).toBe(8);
    expect(text?.text).toBe(TEXT);
    expect(random?.method).toBe(0);
  });

  it('always deflates or always stores when asked', async () => {
    const entries: ArchiveEntry[] = [{ name: 'random.bin', data: noise(256) }, { name: 'text.txt', data: TEXT }];

    expect((await readZip(await createZip(entries, { compression: 'deflate' }))).map((entry) => entry.method))
      .toEqual([8, 8]);
    expect((await readZip(await createZip(entries, { compression: 'store' }))).map((entry) => entry.method))
      .toEqual([0, 0]);
  });

  it('writes the date of each file', async () => {
    const date = new Date(2026, 11, 11, 15, 42, 37);
    const [entry] = await readZip(await createZip([{ name: 'a.txt', data: 'a', date }]));

    expect({ date: entry?.date, time: entry?.time }).toEqual(dosDateTime(date));
  });

  it('takes the files from an async iterable, one by one', async () => {
    const loaded: string[] = [];

    async function* files(): AsyncGenerator<ArchiveEntry> {
      for (const name of ['a.txt', 'b.txt']) {
        loaded.push(name);
        yield { name, data: name };
      }
    }

    const entries = await readZip(await createZip(files()));

    expect(loaded).toEqual(['a.txt', 'b.txt']);
    expect(entries.map((entry) => entry.text)).toEqual(['a.txt', 'b.txt']);
  });

  it('makes an empty ZIP of no files', async () => {
    const zip = await createZip([]);

    expect(zip.size).toBe(22);
    expect(await readZip(zip)).toEqual([]);
  });

  it('refuses a file without a name', async () => {
    await expect(createZip([{ name: '', data: 'x' }])).rejects.toThrow(RangeError);
  });
});
