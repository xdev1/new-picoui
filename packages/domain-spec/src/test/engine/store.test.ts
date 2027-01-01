import { describe, expect, it } from 'vitest';

import type { DomainData } from '../../main/api/index.js';
import { backendOf as backendWith } from '../../main/engine/connect.js';
import type { Store, StoreQuery, StoreReader } from '../../main/engine/index.js';
import { connect, memoryFiles, memoryStore, memoryStores, storeContract } from '../../main/engine/index.js';
import { today } from '../../main/index.js';
import { agendaItem, BoardId, board, domain, MeetingId, meeting, membership, person } from '../board-manager.js';
import { admin, anna, backendOf, ben, engine, seeds, times } from './board-manager-engine.js';

// A store that keeps nothing but JSON, as one with a database does, and notes what it is asked.
function jsonStore() {
  const inner = memoryStore(domain.model);
  const asked: StoreQuery[] = [];
  const written: string[] = [];
  const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

  const reading = (reader: StoreReader): StoreReader => ({
    rows: async (query) => {
      asked.push(query);

      return copy(await reader.rows(copy(query)));
    },
  });

  const store: Store = {
    read: (run) => inner.read((reader) => run(reading(reader))),
    transaction: (run) =>
      inner.transaction((tx) =>
        run({
          ...reading(tx),
          put: (entity, rows) => {
            written.push(entity);

            return tx.put(entity, copy(rows));
          },
          delete: (entity, ids) => {
            written.push(entity);

            return tx.delete(entity, ids);
          },
        })
      ),
  };

  return { store, asked, written, backend: backendWith(engine, { store, files: memoryFiles(), ...times }, seeds) };
}

const b1 = BoardId.of('b1');
const m1 = MeetingId.of('m1');
const texts = (value: unknown) => JSON.parse(JSON.stringify(value));

describe('a store', () => {
  it('in memory keeps the contract', async () => {
    await storeContract(({ model }) => memoryStores(model));
  });

  it('that sorts wrongly does not', async () => {
    const wrong = ({ model }: DomainData) => (): Store => {
      const store = memoryStore(model);
      const unsorted = (reader: StoreReader): StoreReader => ({
        rows: ({ sort: _, ...query }) => reader.rows(query),
      });

      return { ...store, read: (run) => store.read((reader) => run(unsorted(reader))) };
    };

    await expect(storeContract(wrong)).rejects.toThrow(
      'The store is not right: the answer to {"entity":"thing","sort"',
    );
  });

  it('whose tenants share their rows does not', async () => {
    const shared = ({ model }: DomainData) => {
      const store = memoryStore(model);

      return () => store;
    };

    await expect(storeContract(shared)).rejects.toThrow('a tenant has nothing of another one');
  });

  it('in memory is the same one for a tenant each time', () => {
    const storeOf = memoryStores(domain.model);

    expect(storeOf('acme')).toBe(storeOf('acme'));
    expect(storeOf('acme')).not.toBe(storeOf('zeta'));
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

  it('is asked the whole of a query', async () => {
    const { backend, asked } = jsonStore();
    const queries = [
      {
        where: { board: b1, start: { min: Temporal.PlainDateTime.from('2027-01-01T00:00') } },
        sort: [{ by: 'title', direction: 'desc' }],
        page: { offset: 0, limit: 1 },
      },
      { where: { board: b1 }, search: 'budget', page: { offset: 0, limit: 1 } },
      { where: { board: b1, items: { min: 1 } } },
      { where: { 'board.name': 'Supervisory board' } },
      { where: { board: b1, attendee: anna.id } },
      { where: { board: b1 }, sort: 'items' },
      { where: { start: { min: today } } },
    ];

    for (const user of [admin, anna]) {
      for (const query of queries as unknown as Parameters<ReturnType<typeof backend.dataFor>['find']>[1][]) {
        await backend.dataFor(user).find(board);
        asked.length = 0;

        const found = await backend.dataFor(user).find(meeting, query as never);
        const expected = await backendOf().dataFor(user).find(meeting, query as never);

        expect(asked.filter((each) => each.entity === 'meeting')).toHaveLength(1);
        expect(found.records.map((each) => each.id)).toEqual(expected.records.map((each) => each.id));
        expect(found.total).toBe(expected.total);
      }
    }
  });

  it('is asked and written as often for many records that go with one as for few', async () => {
    const { backend, asked, written } = jsonStore();
    const data = backend.dataFor(admin);

    const callsFor = async (count: number) => {
      const made = await data.create(board, { name: `With ${count}` });
      const id = made.ok ? made.value.id : b1;

      for (let i = 0; i < count; i++) {
        const start = Temporal.PlainDateTime.from('2027-03-01T10:00').add({ days: i });
        const held = await data.create(meeting, { board: id, title: `Meeting ${i}`, start });

        for (const title of held.ok ? ['One', 'Two'] : []) {
          await data.create(agendaItem, { meeting: held.ok ? held.value.id : m1, title });
        }
      }

      asked.length = 0;
      written.length = 0;

      expect(await data.remove(board, [id])).toMatchObject({ ok: true });
      expect((await data.find(meeting, { where: { board: id } })).total).toBe(0);

      return [asked.length, written.length];
    };

    const few = await callsFor(1);

    expect(await callsFor(6)).toEqual(few);
    expect(few[1]).toBeLessThanOrEqual(4);
  });

  it('is run by `connect`, with its files', async () => {
    const backend = connect(engine, { store: memoryStore(domain.model), files: memoryFiles(), ...times });
    const data = backend.dataFor(admin);

    expect((await data.find(board)).total).toBe(0);
    expect(await data.create(board, { name: 'First' })).toMatchObject({ ok: true, value: { name: 'First' } });
    expect((await data.find(board)).total).toBe(1);
    expect(await data.upload(new File(['x'], 'x.txt'))).toMatchObject({ name: 'x.txt', uploadedBy: admin.id });
  });
});
