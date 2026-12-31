import { describe, expect, it } from 'vitest';

import type { AnyEntity, AnyQuery, DomainData, Engine, StoredRow } from '../../main/api/index.js';
import { backendOf } from '../../main/engine/connect.js';
import { answerQuery, memoryFiles, memoryStore } from '../../main/engine/index.js';
import type { Moment } from '../../main/engine/plan.js';
import { Planner } from '../../main/engine/plan.js';
import { UserRights } from '../../main/engine/rights.js';
import {
  and,
  belongsTo,
  collect,
  computed,
  dateTime,
  defineDomain,
  defineModel,
  domainFor,
  entity,
  exists,
  file,
  id,
  link,
  not,
  number,
  text,
  today,
} from '../../main/index.js';
import { checkCondition, checkQuery } from '../../main/reading/check-condition.js';
import { agendaItem, BoardId, board, domain, meeting, membership, PersonId, person } from '../board-manager.js';
import type { User } from './board-manager-engine.js';
import { admin, anna, ben, engine, seeds, times } from './board-manager-engine.js';

const moment: Moment = {
  now: Temporal.Instant.from('2027-01-10T08:00:00Z'),
  today: Temporal.PlainDate.from('2027-01-10'),
  timeZone: 'Europe/Berlin',
};

const known = engine as unknown as Engine;

/** The seed's backend, its rows, and the plans of a user's lists. */
async function start(user: User) {
  const store = memoryStore(domain.model);
  const data = backendOf(engine, { store, files: memoryFiles(), ...times }, seeds).dataFor(user);

  await data.find(person);

  const names = Object.keys(domain.model.entities);
  const tables = await store.read(async (reader) =>
    new Map(
      await Promise.all(
        names.map(async (each) => [each, (await reader.rows({ entity: each })).rows.map(({ row }) => row)] as const),
      ),
    )
  );
  const planner = new Planner(known, moment, new UserRights(known, user, user.id));
  const planOf = ({ name }: AnyEntity, query: object) =>
    planner.list(checkQuery(domain as DomainData, name, query as AnyQuery));

  return { data, tables, planOf };
}

const lists: readonly (readonly [AnyEntity, object])[] = [
  [meeting, {}],
  [meeting, { where: { status: 'planned', start: { min: today } }, sort: 'board.name', page: { offset: 0, limit: 2 } }],
  [meeting, { where: { attendee: PersonId.of('ben') }, sort: [{ by: 'duration', direction: 'desc' }] }],
  [agendaItem, { where: { 'presenter.name': 'Anna' }, search: 'open' }],
  [agendaItem, { where: { 'meeting.title': 'Budget' }, search: 'open' }],
  [membership, { where: and({ role: { in: ['chair', 'secretary'] } }, not({ board: BoardId.of('b3') })) }],
  [board, { where: { members: { min: 2 } }, sort: 'nextMeeting' }],
  [person, { where: { boards: BoardId.of('b1'), 'organization.name': { contains: 'acm' } } }],
];

describe.each([['an admin', admin], ['a chair of one board', anna], ['a chair of another one', ben]])(
  'the plans of %s',
  (_, user) => {
    it.each(lists.map(([entity, query], index) => [`${index} ${entity.name}`, entity, query] as const))(
      'find what the data provider finds: %s',
      async (_name, entity, query) => {
        const { data, tables, planOf } = await start(user);
        const plan = planOf(entity, query);
        const { rows, total } = answerQuery((each) => tables.get(each) as readonly StoredRow[], plan);
        const found = await data.find(entity as typeof meeting, query);

        expect(rows.map(({ row }) => row.id)).toEqual(found.records.map((each) => each.id));
        expect(total).toBe(found.total);
        expect(JSON.stringify(plan)).toMatchSnapshot();

        for (const [index, { selected }] of rows.entries()) {
          const record = found.records[index] as unknown as Record<string, unknown> & { can: Record<string, unknown> };

          for (const [name, value] of Object.entries(selected)) {
            const [kind, field = ''] = name.split(':');
            const expected = kind === 'can' ? record.can[field] : record[field];

            // A value in its stored form.
            expect([name, value]).toEqual([
              name,
              expected instanceof Temporal.PlainDateTime ? String(expected) : expected,
            ]);
          }
        }
      },
    );
  },
);

describe('a plan', () => {
  const NoteId = id('note');
  const note = entity(NoteId, {
    fields: {
      text: text(),
      at: dateTime(),
      zoned: dateTime({ zone: true }),
      attached: file(),
      size: number({ restricted: true }),
      next: belongsTo(NoteId, { onDelete: 'clear' }),
      others: computed(belongsTo(NoteId, { multiple: true })),
    },
  });
  const pair = link(id('pair'), { between: { from: NoteId, to: NoteId } });
  const model = defineModel([note, pair]);
  const notes = defineDomain({
    model,
    formulas: [domainFor(model).formulas(note, { others: collect(pair, 'from', 'to') })],
    choices: [
      domainFor(model).choicesOf(note, {
        next: ({ own, from }) => not(exists(note, { next: own('id'), text: from('text') })),
      }),
    ],
  });
  const planner = new Planner({ domain: notes } as unknown as Engine, moment);
  const scope = { refs: ['today'], exists: true, filters: true } as const;
  const testOf = (where: object) => planner.test('note', checkCondition(notes, 'note', where, scope), 'asked');
  const row = (key: string, values: StoredRow['values']): StoredRow => ({ id: key, version: '', position: 0, values });
  const rows = [
    row('a', { at: '2027-01-09T23:59:59', zoned: '2027-01-10T00:30:00+01:00[Europe/Berlin]' }),
    row('b', { at: '2027-01-10T00:00:00', attached: { uploadedAt: '2027-01-09T23:00:00Z' } }),
    row('c', { at: '2027-01-11T00:00:00', attached: { uploadedAt: '2027-01-10T23:00:00Z' } }),
  ];
  const pairs = ['ba', 'bc', 'ca', 'cb'].map((key) => row(key, { from: key[0], to: key[1] }));
  const idsOf = (where: object) =>
    answerQuery((name) => (name === 'note' ? rows : pairs), { entity: 'note', where: testOf(where) }).rows.map((each) =>
      each.row.id
    ).join('');

  it('asks a time by the business\'s day', () => {
    expect(idsOf({ at: today })).toBe('b');
    expect(idsOf({ at: { min: today } })).toBe('bc');
    expect(idsOf({ at: { max: today } })).toBe('ab');
    expect(idsOf({ zoned: today })).toBe('a');
    expect(idsOf({ 'attached.uploadedAt': today })).toBe('b');
    // One of them is of that day, not one before its end and another one after its start.
    expect(idsOf({ 'others.at': today })).toBe('c');
  });

  it('knows the edited record, which does not count against its own choices', () => {
    const condition = notes.choices['note']?.['next'];

    expect(
      condition
        && planner.test('note', condition, 'described', {
          from: new Map([['text', ['x']]]),
          without: { entity: 'note', id: 'n1' },
        }),
    ).toEqual({
      kind: 'not',
      test: {
        kind: 'exists',
        entity: 'note',
        where: {
          kind: 'and',
          tests: [
            {
              kind: 'compare',
              value: { kind: 'field', path: ['next'], type: 'key', many: false },
              operator: 'equals',
              with: { kind: 'outer', up: 1, value: { kind: 'id' } },
            },
            {
              kind: 'compare',
              value: { kind: 'field', path: ['text'], type: 'text', many: false },
              operator: 'equals',
              with: { kind: 'constant', values: ['x'] },
            },
            {
              kind: 'not',
              test: {
                kind: 'compare',
                value: { kind: 'id' },
                operator: 'equals',
                with: { kind: 'constant', values: ['n1'] },
              },
            },
          ],
        },
      },
    });
  });

  it('reads a restricted field by who reads', () => {
    const guarded = (answer: boolean) =>
      new Planner({ domain: notes } as unknown as Engine, moment, {
        fieldAnswer: () => answer,
      } as unknown as UserRights);

    expect(guarded(false).value('note', 'size', 'engine')).toMatchObject({ kind: 'field' });
    expect(guarded(true).value('note', 'size', 'described')).toMatchObject({ kind: 'field' });
    expect(guarded(false).value('note', 'size', 'described')).toMatchObject({
      kind: 'guarded',
      where: { kind: 'or', tests: [] },
    });
  });
});
