import { describe, expect, it } from 'vitest';

import { backendOf as backendWith } from '../../main/engine/connect.js';
import type { FileStore, Store, StoredRow } from '../../main/engine/index.js';
import {
  defineEngine,
  engineFor,
  inMemory,
  memoryFiles,
  memoryStore,
  QueryError,
  StoreConflict,
  storedModelOf,
} from '../../main/engine/index.js';
import {
  computed,
  date,
  defineDomain,
  defineModel,
  domainFor,
  entity,
  file,
  group,
  id,
  number,
  provided,
  text,
} from '../../main/index.js';
import { document, domain, MeetingId } from '../board-manager.js';
import { admin, anna, backendOf, engine, seeds, times } from './board-manager-engine.js';

const m1 = MeetingId.of('m1');
const plan = new File(['hello'], 'plan.txt', { type: 'text/plain' });

/** The seed's backend with its files' rows to look at. */
function watched({ files = {}, conflicts = 0 }: { files?: Partial<FileStore>; conflicts?: number } = {}) {
  const inner = memoryStore(domain.model);
  const contents = memoryFiles();
  const time = { now: times.clock() };
  let left = conflicts;
  const count = { runs: 0 };
  const store: Store = {
    ...inner,
    transaction: (run) =>
      inner.transaction(async (tx) => {
        const done = await run(tx);
        const isDocument = (await tx.rows({ entity: 'document' })).rows.length > 0;

        count.runs += isDocument ? 1 : 0;

        if (isDocument && left > 0) {
          left -= 1;

          throw new StoreConflict();
        }

        return done;
      }),
  };
  const backend = backendWith(engine, {
    store,
    files: { ...contents, ...files },
    timeZone: times.timeZone,
    clock: () => time.now,
  }, seeds);
  const rows = async (): Promise<readonly StoredRow[]> =>
    (await inner.read((reader) => reader.rows({ entity: '_upload' }))).rows.map(({ row }) => row);
  const states = async () => (await rows()).map(({ values }) => values['state']);

  return { backend, contents, count, data: backend.dataFor(anna), rows, states, time };
}

describe('the address of a file', () => {
  const PaperId = id('paper');
  const paper = entity(PaperId, {
    fields: {
      signed: group({ on: date(), scan: file() }),
      secret: file({ restricted: true }),
      note: text(),
      looked: computed(number()),
    },
  });
  const model = defineModel([paper]);
  const papers = defineDomain({ model, formulas: [domainFor(model).formulas(paper, { looked: provided() })] });
  const { allow, provide } = engineFor<typeof papers, string>();
  const start = () => {
    const count = { asked: 0 };
    const backend = inMemory(
      defineEngine({
        domain: papers,
        access: [
          allow(paper, {
            read: ({ user }) => user !== 'nobody',
            write: () => true,
            fields: { secret: { read: ({ user }) => user === 'boss' } },
          }),
        ],
        provided: [
          provide(paper, {
            looked: () => {
              count.asked += 1;

              return count.asked;
            },
          }),
        ],
        userId: (user: string) => user,
      }),
      times,
    );

    return { backend, count };
  };

  it('is asked by its path, also within a group, and nothing else is worked out', async () => {
    const { backend, count } = start();
    const data = backend.dataFor('boss');
    const [scan, secret] = [await data.upload(plan), await data.upload(plan)];
    const created = await data.create(paper, { signed: { scan }, secret });

    if (!created.ok) {
      throw new Error(created.error.kind);
    }

    const { id: paperId } = created.value;

    count.asked = 0;

    expect(await data.fileUrl(paper, paperId, 'signed.scan')).toBeDefined();
    expect(await data.fileUrl(paper, paperId, 'secret')).toBeDefined();
    expect(await backend.dataFor('clerk').fileUrl(paper, paperId, 'signed.scan')).toBeDefined();
    expect(await backend.dataFor('clerk').fileUrl(paper, paperId, 'secret')).toBeUndefined();
    expect(await backend.dataFor('nobody').fileUrl(paper, paperId, 'signed.scan')).toBeUndefined();
    expect(count.asked).toBe(0);
  });

  it('is asked of a field that is one', async () => {
    const data = start().backend.dataFor('boss');

    for (const path of ['note', 'signed', 'signed.on', 'signed.scan.name', 'constructor', '']) {
      await expect(data.fileUrl(paper, PaperId.of('p1'), path as never)).rejects.toBeInstanceOf(QueryError);
    }

    expect(await data.fileUrl(paper, PaperId.of('p1'), 'signed.scan')).toBeUndefined();
  });
});

describe('files', () => {
  const upload = (user: typeof anna, backend = backendOf()) =>
    backend.dataFor(user).upload(new File(['hello'], 'plan.txt', { type: 'text/plain' }));

  it('are uploaded, saved with a record and loaded by who may read it', async () => {
    const backend = backendOf();
    const data = backend.dataFor(anna);
    const file = await upload(anna, backend);
    const created = await data.create(document, {
      meeting: m1,
      file: { ...file, name: 'Plan', size: 1, uploadedBy: 'x' },
    });

    if (!created.ok) {
      throw new Error(created.error.kind);
    }

    // Only its name is the user's.
    expect(created.value.file).toEqual({ ...file, name: 'Plan' });

    const url = await data.fileUrl(document, created.value.id, 'file');

    expect(await (await fetch(url ?? '')).text()).toBe('hello');
    expect(await backend.dataFor(admin).fileUrl(document, created.value.id, 'file')).toBe(url);
    expect(await backend.dataFor({ ...admin, isAdmin: false }).fileUrl(document, created.value.id, 'file'))
      .toBeUndefined();

    const { id: documentId } = created.value;

    expect(await data.update(document, documentId, { file: { ...created.value.file, name: '' } })).toMatchObject({
      error: { problems: [{ field: 'file.name', code: 'required' }] },
    });
    expect(await data.update(document, documentId, { file: { ...created.value.file, name: 'B' } })).toMatchObject({
      value: { file: { name: 'B', size: 5 } },
    });

    expect(await data.remove(document, [documentId])).toMatchObject({ ok: true });
    await expect(fetch(url ?? '')).rejects.toThrow();
  });

  it('are not another user\'s, nor another record\'s, nor discarded ones', async () => {
    const backend = backendOf();
    const data = backend.dataFor(anna);
    const refused = { error: { problems: [{ field: 'file', code: 'file' }] } };
    const of = await upload(admin, backend);

    expect(await data.create(document, { meeting: m1, file: of })).toMatchObject(refused);

    const own = await upload(anna, backend);

    expect(await data.create(document, { meeting: m1, file: own })).toMatchObject({ ok: true });
    expect(await data.create(document, { meeting: m1, file: own })).toMatchObject(refused);

    const gone = await upload(anna, backend);

    await data.discard([gone, own]);

    expect(await data.create(document, { meeting: m1, file: gone })).toMatchObject(refused);
    // An upload is one record's, also for the engine's own code within one change.
    const twice = await upload(anna, backend);
    const both = backend.transaction(async (tx) => {
      await tx.create(document, { meeting: m1, file: twice });
      await tx.create(document, { meeting: m1, file: twice });
    });

    await expect(both).rejects.toMatchObject({ error: { problems: [{ field: 'file', code: 'file' }] } });
    expect(await data.create(document, { meeting: m1, file: twice })).toMatchObject({ ok: true });

    // One that a record has stays.
    const { records } = await data.find(document);

    expect(await data.fileUrl(document, records[0]?.id as never, 'file')).toBeDefined();
  });

  it('are a row each, by the time and the user of the upload', async () => {
    const { data, rows } = watched();
    const file = await data.upload(plan);

    expect(await rows()).toMatchObject([{
      id: file.id,
      values: {
        name: 'plan.txt',
        type: 'text/plain',
        size: 5,
        uploadedAt: '2027-01-10T08:00:00Z',
        uploadedBy: 'anna',
        state: 'staged',
      },
    }]);
    expect(Object.keys(storedModelOf(domain.model).entities)).toEqual([
      ...Object.keys(domain.model.entities),
      '_upload',
    ]);
    // The engine's own: nobody asks for them.
    await expect(data.find({ ...document, name: '_upload' } as never)).rejects.toThrow();
  });

  it('stay staged where the save fails', async () => {
    const { data, states } = watched();
    const file = await data.upload(plan);

    expect(await data.create(document, { meeting: MeetingId.of('nope'), file })).toMatchObject({ ok: false });
    expect(await states()).toEqual(['staged']);
    expect(await data.create(document, { meeting: m1, file })).toMatchObject({ ok: true });
    expect(await states()).toEqual(['kept']);
  });

  it('are kept once by a change that is tried again', async () => {
    const { data, states, count } = watched({ conflicts: 2 });
    const file = await data.upload(plan);
    const created = await data.create(document, { meeting: m1, file });

    expect(created).toMatchObject({ ok: true, value: { file: { id: file.id } } });
    expect(count.runs).toBe(3);
    expect(await states()).toEqual(['kept']);
    expect((await data.find(document)).total).toBe(1);
  });

  it('go when their record has another one', async () => {
    const { data, contents, rows } = watched();
    const [one, two] = [await data.upload(plan), await data.upload(plan)];
    const created = await data.create(document, { meeting: m1, file: one });

    if (!created.ok) {
      throw new Error(created.error.kind);
    }

    expect(await data.update(document, created.value.id, { file: two })).toMatchObject({ ok: true });
    expect((await rows()).map(({ id, values }) => [id, values['state']])).toEqual([[two.id, 'kept']]);
    expect(await contents.url(one.id)).toBeUndefined();
    expect(await contents.url(two.id)).toBeDefined();
  });

  it('are swept later where their contents could not be removed', async () => {
    let isBroken = true;
    const contents = memoryFiles();
    const { backend, data, states } = watched({
      files: {
        ...contents,
        remove: async (ids) => {
          if (isBroken) {
            throw new Error('no disk');
          }

          await contents.remove(ids);
        },
      },
    });
    const file = await data.upload(plan);
    const created = await data.create(document, { meeting: m1, file });

    // The record is deleted all the same.
    expect(created.ok && (await data.remove(document, [created.value.id])).ok).toBe(true);
    expect(await states()).toEqual(['dropped']);
    await expect(backend.sweep()).rejects.toThrow('no disk');
    expect(await states()).toEqual(['dropped']);

    isBroken = false;

    expect(await backend.sweep()).toBe(1);
    expect(await states()).toEqual([]);
    expect(await contents.url(file.id)).toBeUndefined();
    expect(await backend.sweep()).toBe(0);
  });

  it('are swept once they were in no record for a day', async () => {
    const { backend, data, time, rows, contents } = watched();
    const old = await data.upload(plan);
    const kept = await data.upload(plan);

    expect(await data.create(document, { meeting: m1, file: kept })).toMatchObject({ ok: true });

    time.now = time.now.add({ hours: 23 });

    const young = await data.upload(plan);

    expect(await backend.sweep()).toBe(0);

    time.now = time.now.add({ hours: 2 });

    expect(await backend.sweep()).toBe(1);
    expect((await rows()).map(({ id }) => id)).toEqual([kept.id, young.id]);
    expect(await contents.url(old.id)).toBeUndefined();
    expect(await backend.sweep({ stagedFor: Temporal.Duration.from({ hours: 1 }) })).toBe(1);
  });

  it('are given up where their contents were not stored', async () => {
    const { data, states } = watched({
      files: {
        put: async () => {
          throw new Error('no disk');
        },
      },
    });

    await expect(data.upload(plan)).rejects.toThrow('no disk');
    expect(await states()).toEqual([]);
  });
});
