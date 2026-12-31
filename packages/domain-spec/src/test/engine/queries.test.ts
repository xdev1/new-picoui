import { describe, expect, it } from 'vitest';

import { backendOf } from '../../main/engine/connect.js';
import type { Store, StoreQuery } from '../../main/engine/index.js';
import { defineEngine, engineFor, inMemory, memoryFiles, memoryStore, seed } from '../../main/engine/index.js';
import {
  belongsTo,
  computed,
  defineDomain,
  defineModel,
  derived,
  domainFor,
  entity,
  first,
  group,
  id,
  list,
  max,
  number,
  oneOf,
  text,
  through,
} from '../../main/index.js';
import { agendaItem, BoardId, domain, MeetingId, meeting, membership } from '../board-manager.js';
import { anna, engine, seeds, times } from './board-manager-engine.js';

/** The seed's data for a user, and what a call asks of the store. */
async function counted() {
  const inner = memoryStore(domain.model);
  const asked: StoreQuery[] = [];
  const store: Store = {
    ...inner,
    read: (run) =>
      inner.read((reader) =>
        run({
          rows: (query) => {
            asked.push(query);

            return reader.rows(query);
          },
        })
      ),
  };
  const data = backendOf(engine, { store, files: memoryFiles(), ...times }, seeds).dataFor(anna);

  await data.find(meeting);

  const during = async (run: () => Promise<unknown>) => {
    asked.length = 0;
    await run();

    return asked.map((each) => each.entity);
  };

  return { data, during };
}

describe('the store\'s queries', () => {
  it('are one for a list with its computed values and rights', async () => {
    const { data, during } = await counted();

    expect(await during(() => data.find(meeting))).toEqual(['meeting']);
    expect(await during(() => data.find(meeting, { search: 'budget', sort: 'items', page: { offset: 0, limit: 5 } })))
      .toEqual(['meeting']);
  });

  it('are one more for each relation that is included', async () => {
    const { data, during } = await counted();

    expect(await during(() => data.find(meeting, { include: { board: ['name'] } }))).toEqual(['meeting', 'board']);
    expect(await during(() => data.get(meeting, MeetingId.of('m1'), { include: { board: ['name', 'members'] } })))
      .toEqual(['meeting', 'board']);
  });

  it('are one for a record and for the choices of a relation', async () => {
    const { data, during } = await counted();

    expect(await during(() => data.get(meeting, MeetingId.of('m1')))).toEqual(['meeting']);
    expect(
      await during(() => data.choices(membership, 'person', { values: { board: BoardId.of('b1') }, show: ['name'] })),
    )
      .toEqual(['person']);
    // With what the form's meeting says of its board.
    expect(
      await during(() =>
        data.choices(agendaItem, 'presenter', { values: { meeting: MeetingId.of('m1') }, show: ['name'] })
      ),
    ).toEqual(['meeting', 'person']);
  });
});

describe('a record', () => {
  const StepId = id('step');
  const status = oneOf({ open: {}, closed: { reason: text() } }, { default: 'open' });
  const step = entity(StepId, {
    fields: {
      name: text({ required: true }),
      next: belongsTo(StepId, { onDelete: 'clear' }),
      size: number(),
      status,
      address: group({ near: belongsTo(StepId) }),
      lines: list({ step: belongsTo(StepId) }),
      double: computed(number()),
      nextDouble: computed(number()),
      nextStatus: computed(status),
      firstStatus: computed(status),
      lastStatus: computed(status),
    },
  });
  const model = defineModel([step]);
  const steps = defineDomain({
    model,
    formulas: [
      domainFor(model).formulas(step, {
        double: derived(({ size }) => (size ?? 0) * 2),
        nextDouble: through('next.double'),
        nextStatus: through('next.status' as never),
        firstStatus: first(step, 'next', 'status') as never,
        lastStatus: max(step, 'next', 'status') as never,
      }),
    ],
  });
  const { allow } = engineFor<typeof steps, null>();
  const start = () =>
    inMemory(defineEngine({ domain: steps, access: [allow(step, { read: () => true, write: () => true })] }), {
      ...times,
      seed: [
        seed(step, [
          { id: 's3', name: 'Third', next: StepId.of('s1'), size: 3, status: { is: 'closed', reason: 'Done' } },
          { id: 's2', name: 'Second', next: StepId.of('s1'), status: { is: 'open' } },
          { id: 's1', name: 'First', next: StepId.of('s3'), size: 1, address: { near: StepId.of('s2') } },
          { id: 's0', name: 'Last', lines: [{ step: StepId.of('s3') }] },
        ]),
      ],
    }).dataFor(null);

  it('has what a function makes of a related one, and whole states', async () => {
    const data = start();

    expect(await data.get(step, StepId.of('s1'))).toMatchObject({
      double: 2,
      nextDouble: 6,
      nextStatus: { is: 'closed', reason: 'Done' },
      firstStatus: { is: 'closed', reason: 'Done' },
      lastStatus: { is: 'closed', reason: 'Done' },
    });
    expect((await data.get(step, StepId.of('s2'), { include: { next: ['double', 'nextDouble'] } }))?.related.next)
      .toEqual({ id: 's1', double: 2, nextDouble: 6 });
    expect(await data.get(step, StepId.of('s0'))).not.toHaveProperty('nextDouble');
  });

  it('comes in the order in which all were made, and is held by a relation within its fields', async () => {
    const data = start();
    const created = await data.create(step, { name: 'New' });
    const { records } = await data.find(step);

    expect(records.map(({ name }) => name)).toEqual(['Third', 'Second', 'First', 'Last', 'New']);
    expect(created.ok).toBe(true);

    for (const [each, count] of [['s2', 1], ['s3', 2]] as const) {
      expect(await data.remove(step, [StepId.of(each)])).toMatchObject({
        ok: false,
        error: { kind: 'notPossible', code: 'inUse', params: { entity: 'step', count } },
      });
    }

    expect((await data.remove(step, [StepId.of('s0')])).ok).toBe(true);
    expect((await data.remove(step, [StepId.of('s3')])).ok).toBe(true);
    expect((await data.get(step, StepId.of('s1')))?.next).toBeUndefined();
  });
});
