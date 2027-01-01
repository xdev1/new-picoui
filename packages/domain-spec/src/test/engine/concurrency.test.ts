import { describe, expect, it, vi } from 'vitest';

import type { DomainData } from '../../main/api/index.js';
import { backendOf as backendWith } from '../../main/engine/connect.js';
import type { Store, StoreTransaction } from '../../main/engine/index.js';
import { connect, memoryFiles, memoryStore, StoreConflict, storeContract } from '../../main/engine/index.js';
import {
  agendaItem,
  agendaSection,
  approveMinutes,
  BoardId,
  board,
  cancel,
  domain,
  MeetingId,
  markHeld,
  meeting,
  membership,
  PersonId,
} from '../board-manager.js';
import { anna, backendOf, engine, seeds, times } from './board-manager-engine.js';

/** A store that gives up a transaction at its end; `conflicts`: by how often it was tried. */
function conflicting(conflicts: (tried: number) => boolean) {
  const inner = memoryStore(domain.model);
  const count = { runs: 0 };
  let tried = 0;
  const store: Store = {
    ...inner,
    transaction: (run) =>
      inner.transaction(async (tx) => {
        const done = await run(tx);

        count.runs += 1;
        tried += 1;

        if (conflicts(tried)) {
          throw new StoreConflict();
        }

        tried = 0;

        return done;
      }),
  };

  return { store, count };
}

const [m1, m3] = [MeetingId.of('m1'), MeetingId.of('m3')];
const b1 = BoardId.of('b1');
const start = Temporal.PlainDateTime.from('2027-04-01T10:00');

const writes = (data: ReturnType<ReturnType<typeof backendOf>['dataFor']>) => [
  () => data.create(meeting, { board: b1, title: 'New', start }),
  () => data.create(meeting, { board: b1, title: '' as never, start }),
  () => data.create(membership, { board: b1, person: PersonId.of('ben') }),
  () => data.update(meeting, m1, { title: 'Changed' }),
  () => data.update(meeting, m1, { title: 'Late' }, { version: 'another' }),
  () => data.update(board, b1, { name: 'Not mine' }),
  () => data.run(markHeld, m1),
  () => data.run(cancel, m1, { reason: 'Too late' }),
  () => data.run(approveMinutes, m3),
  () => data.remove(meeting, [m3]),
];

const withoutKeys = (value: unknown) =>
  JSON.parse(
    JSON.stringify(value, (key, each) => (key === 'id' || key === 'version' || key === 'meeting' ? undefined : each)),
  );

describe('two changes at once', () => {
  it('are made as if one came after the other: a change is tried again', async () => {
    const { store, count } = conflicting((tried) => tried === 1);
    const [once, twice] = [
      backendOf().dataFor(anna),
      backendWith(engine, { store, files: memoryFiles(), ...times }, seeds).dataFor(anna),
    ];

    await twice.find(meeting);
    expect(count.runs).toBe(2);

    for (const [index, write] of writes(twice).entries()) {
      expect(withoutKeys(await write())).toEqual(withoutKeys(await writes(once)[index]?.()));
    }

    for (const entity of [meeting, membership, agendaItem, agendaSection]) {
      expect(withoutKeys(await twice.find(entity as typeof meeting))).toEqual(
        withoutKeys(await once.find(entity as typeof meeting)),
      );
    }
  });

  it('are refused as a conflict where the store never ends one', async () => {
    const { store, count } = conflicting(() => true);
    const backend = connect(engine, { store, files: memoryFiles(), ...times });

    const run = vi.fn((tx: Parameters<Parameters<typeof backend.transaction>[0]>[0]) =>
      tx.create(board, { name: 'x' })
    );

    await expect(backend.transaction(run)).rejects.toThrow(StoreConflict);
    expect(run).toHaveBeenCalledTimes(3);
    expect(count.runs).toBe(3);
    expect(await backend.dataFor({ ...anna, isAdmin: true }).create(board, { name: 'x' })).toEqual({
      ok: false,
      error: { kind: 'conflict' },
    });
  });

  it('are tried again where a call within one throws, also where a rule catches it', async () => {
    const inner = memoryStore(domain.model);
    let isThrown = false;
    const store: Store = {
      ...inner,
      transaction: (run) =>
        inner.transaction((tx) =>
          run({
            ...tx,
            put: async (...args: Parameters<StoreTransaction['put']>) => {
              if (!isThrown) {
                isThrown = true;

                throw new StoreConflict();
              }

              await tx.put(...args);
            },
          })
        ),
    };
    const backend = connect(engine, { store, files: memoryFiles(), ...times });
    const run = vi.fn(async (tx: Parameters<Parameters<typeof backend.transaction>[0]>[0]) => {
      await tx.create(board, { name: 'First' }).catch(() => {});
    });

    await backend.transaction(run);

    expect(run).toHaveBeenCalledTimes(2);
    expect((await backend.dataFor(anna).find(board)).total).toBe(1);
  });

  it('are what the contract of a store asks for', async () => {
    // Reads as they were at its start, all writes at its end: what came between is not seen.
    const forgetful = ({ model }: DomainData) => (): Store => {
      const inner = memoryStore(model);

      return {
        ...inner,
        transaction: async (run) => {
          const changes: ((tx: StoreTransaction) => Promise<void>)[] = [];
          const value = await inner.read((reader) =>
            run({
              rows: async (query) => {
                let answer = await reader.rows(query);

                // With its own writes, on a copy that is given up.
                await inner.transaction(async (tx) => {
                  if (changes.length > 0) {
                    for (const each of changes) {
                      await each(tx);
                    }

                    answer = await tx.rows(query);
                  }

                  throw new Error('given up');
                }).catch(() => {});

                return answer;
              },
              put: async (...args) => {
                changes.push((tx) => tx.put(...args));
              },
              delete: async (...args) => {
                changes.push((tx) => tx.delete(...args));
              },
            })
          );

          await inner.transaction(async (tx) => {
            for (const each of changes) {
              await each(tx);
            }
          });

          return value;
        },
      };
    };

    await expect(storeContract(forgetful)).rejects.toThrow(
      'The store is not right: two transactions at once make one row',
    );
  });
});
