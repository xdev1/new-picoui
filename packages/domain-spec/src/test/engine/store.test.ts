import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { backendOf as backendWith } from '../../main/engine/connect.js';
import type { Store, StoredQuery, StoreReader } from '../../main/engine/index.js';
import { connect, memoryFiles, memoryStore, storeContract } from '../../main/engine/index.js';
import { today } from '../../main/index.js';
import { agendaItem, BoardId, board, domain, MeetingId, meeting, membership, person } from '../board-manager.js';
import { admin, anna, backendOf, ben, engine, seeds } from './board-manager-engine.js';

beforeEach(() => {
  vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2027-01-10'));
});

afterEach(() => vi.restoreAllMocks());

type Asked = { call: 'rows' | 'count'; entity: string; query: StoredQuery | undefined };

// A store that keeps nothing but JSON, as one with a database does, and notes what it is asked.
function jsonStore() {
  const inner = memoryStore(domain.model);
  const asked: Asked[] = [];
  const copy = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

  const reading = (reader: StoreReader): StoreReader => ({
    get: async (entity, id) => copy(await reader.get(entity, id)),
    rows: async (entity, query) => {
      asked.push({ call: 'rows', entity, query });

      return copy(await reader.rows(entity, query));
    },
    count: (entity, query) => {
      asked.push({ call: 'count', entity, query });

      return reader.count(entity, query);
    },
  });

  const store: Store = {
    read: (run) => inner.read((reader) => run(reading(reader))),
    transaction: (run) =>
      inner.transaction((tx) =>
        run({ ...reading(tx), put: (entity, row) => tx.put(entity, copy(row)), delete: tx.delete })
      ),
  };

  return { store, asked, backend: backendWith(engine, { store, files: memoryFiles() }, seeds) };
}

const b1 = BoardId.of('b1');
const m1 = MeetingId.of('m1');
const texts = (value: unknown) => JSON.parse(JSON.stringify(value));

describe('a store', () => {
  it('in memory keeps the contract', async () => {
    await storeContract(memoryStore);
  });

  it('that sorts wrongly does not', async () => {
    const wrong = (model: Parameters<typeof memoryStore>[0]): Store => {
      const store = memoryStore(model);
      const unsorted = (reader: StoreReader): StoreReader => ({
        ...reader,
        rows: (entity, { sort: _, ...query }: StoredQuery = {}) => reader.rows(entity, query),
      });

      return { ...store, read: (run) => store.read((reader) => run(unsorted(reader))) };
    };

    await expect(storeContract(wrong)).rejects.toThrow('The store is not right: the order of []');
  });

  it('of JSON alone gives the same records as the one in memory', async () => {
    const { backend } = jsonStore();
    const include = { board: ['name'] } as const;

    for (const user of [admin, anna, ben]) {
      const [there, here] = [backendOf().dataFor(user), backend.dataFor(user)];

      for (const entity of [board, person, membership, meeting, agendaItem]) {
        const [expected, found] = [await there.find(entity), await here.find(entity)];
        const withoutVersions = (page: typeof found) =>
          texts(page.records).map((each: object) => ({ ...each, version: '' }));

        expect(withoutVersions(found)).toEqual(withoutVersions(expected));
        expect(found.can).toEqual(expected.can);
      }

      expect((await here.get(meeting, m1, { include }))?.related).toEqual(
        (await there.get(meeting, m1, { include }))?.related,
      );
    }

    const start = (await backend.dataFor(admin).get(meeting, m1))?.start;

    expect(start).toBeInstanceOf(Temporal.PlainDateTime);
  });

  it('of JSON alone takes the changes with their rules', async () => {
    const { backend } = jsonStore();
    const data = backend.dataFor(anna);
    const created = await data.create(meeting, {
      board: b1,
      title: 'Stored',
      start: Temporal.PlainDateTime.from('2027-04-01T09:00'),
    });

    expect(created).toMatchObject({ ok: true, value: { title: 'Stored', location: 'Board room, headquarters' } });

    const id = created.ok ? created.value.id : m1;
    const updated = await data.update(meeting, id, { location: undefined });

    expect(updated.ok && 'location' in updated.value).toBe(false);
    expect(await data.update(meeting, id, { location: undefined })).toMatchObject({
      value: { version: updated.ok ? updated.value.version : '' },
    });
    expect(await data.update(meeting, id, { title: '' as never })).toMatchObject({
      ok: false,
      error: { kind: 'invalid' },
    });
    expect((await data.remove(meeting, [id])).ok).toBe(true);
    expect(await data.get(meeting, id)).toBeUndefined();
    expect((await backend.dataFor(ben).update(board, b1, { name: 'x' })).ok).toBe(false);
  });

  it('answers all of a query of stored fields, with its page', async () => {
    const { backend, asked } = jsonStore();
    const data = backend.dataFor(admin);

    await data.find(meeting);
    asked.length = 0;

    const page = await data.find(meeting, {
      where: { board: b1, start: { min: Temporal.PlainDateTime.from('2027-01-01T00:00') } },
      sort: [{ by: 'title', direction: 'desc' }],
      page: { offset: 0, limit: 1 },
    });
    const direct = await backendOf().dataFor(admin).find(meeting, {
      where: { board: b1, start: { min: Temporal.PlainDateTime.from('2027-01-01T00:00') } },
      sort: [{ by: 'title', direction: 'desc' }],
      page: { offset: 0, limit: 1 },
    });

    expect(page.records.map((each) => each.title)).toEqual(direct.records.map((each) => each.title));
    expect(page.total).toBe(direct.total);
    const stored = { kind: 'where', where: { board: 'b1', start: { min: '2027-01-01T00:00:00' } } };

    expect(asked.filter((each) => each.entity === 'meeting')).toEqual([
      {
        call: 'rows',
        entity: 'meeting',
        query: { where: stored, sort: [['title', 'desc']], page: { offset: 0, limit: 1 } },
      },
      { call: 'count', entity: 'meeting', query: { where: stored } },
    ]);
  });

  it('answers the stored part of any other query, and the engine the rest', async () => {
    const { backend, asked } = jsonStore();
    const ofMeetings = () =>
      asked.filter((each) => each.entity === 'meeting').map(({ call, query }) => ({ call, query }));
    const ask = async (user: typeof anna, query: object) => {
      await backend.dataFor(user).find(meeting);
      asked.length = 0;

      const found = await backend.dataFor(user).find(meeting, query as never);
      const expected = await backendOf().dataFor(user).find(meeting, query as never);

      expect(found.records.map((each) => each.id)).toEqual(expected.records.map((each) => each.id));
      expect(found.total).toBe(expected.total);

      return ofMeetings();
    };
    const ofBoard = { kind: 'where', where: { board: 'b1' } };

    // A search, a computed field, another record's field, a filter of the entity: not the store's.
    expect(await ask(admin, { where: { board: b1 }, search: 'budget', page: { offset: 0, limit: 1 } })).toEqual([
      { call: 'rows', query: { where: ofBoard } },
    ]);
    expect(await ask(admin, { where: { board: b1, items: { min: 1 } } })).toEqual([{
      call: 'rows',
      query: { where: ofBoard },
    }]);
    expect(await ask(admin, { where: { 'board.name': 'Supervisory board' } })).toEqual([{ call: 'rows', query: {} }]);
    expect(await ask(admin, { where: { board: b1, attendee: anna.id } })).toEqual([
      { call: 'rows', query: { where: ofBoard } },
    ]);
    expect(await ask(admin, { where: { board: b1 }, sort: 'items' })).toEqual([{
      call: 'rows',
      query: { where: ofBoard },
    }]);
    // The day it is: a time is not compared with it as a text.
    expect(await ask(admin, { where: { start: { min: today } } })).toEqual([{ call: 'rows', query: {} }]);
    // A right that asks other records.
    expect(await ask(anna, { where: { board: b1 }, page: { offset: 0, limit: 1 } })).toEqual([
      { call: 'rows', query: { where: ofBoard } },
    ]);
  });

  it('is run by `connect`, with its files', async () => {
    const backend = connect(engine, { store: memoryStore(domain.model), files: memoryFiles() });
    const data = backend.dataFor(admin);

    expect((await data.find(board)).total).toBe(0);
    expect(await data.create(board, { name: 'First' })).toMatchObject({ ok: true, value: { name: 'First' } });
    expect((await data.find(board)).total).toBe(1);
    expect(await data.upload(new File(['x'], 'x.txt'))).toMatchObject({ name: 'x.txt', uploadedBy: admin.id });
  });
});
