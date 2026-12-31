import { describe, expect, expectTypeOf, it } from 'vitest';

import type { Data, RecordOf, SeenRecordOf, ValueOf, ViewRecordOf, ViewWhereOf } from '../main/index.js';
import {
  action,
  belongsTo,
  check,
  choice,
  choicesOf,
  collect,
  computed,
  count,
  dateTime,
  defineDomain,
  defineModel,
  derived,
  entity,
  exists,
  filter,
  first,
  formulas,
  id,
  min,
  number,
  oneOf,
  provided,
  search,
  sum,
  text,
  through,
} from '../main/index.js';
import {
  agendaItem,
  BoardId,
  board,
  domain,
  ItemDuration,
  meeting,
  membership,
  model,
  organization,
  PersonId,
  person,
  Role,
} from './board-manager.js';

const EmployeeId = id('employee');
const DepartmentId = id('department');

const department = entity(DepartmentId, {
  fields: {
    name: text({ required: true }),
    cost: computed(number({ required: true, restricted: true })),
    people: computed(number({ required: true })),
  },
});

const employee = entity(EmployeeId, {
  fields: {
    name: text({ required: true }),
    department: belongsTo(DepartmentId, { required: true }),
    boss: belongsTo(EmployeeId),
    salary: number({ required: true, restricted: true }),
    bossPay: computed(number({ restricted: true })),
    yearly: computed(number()),
  },
});

const company = defineModel([department, employee]);

describe('an entity of the domain', () => {
  type Meeting = typeof domain.entities.meeting;

  it('gives a view its records, with what may be there of the related ones', () => {
    expectTypeOf<ViewRecordOf<Meeting>['title']>().toEqualTypeOf<string>();
    expectTypeOf<ViewRecordOf<Meeting>['can']['cancel']>().toEqualTypeOf<boolean>();
    expectTypeOf<NonNullable<ViewRecordOf<Meeting>['related']['board']>['name']>().toEqualTypeOf<string | undefined>();
  });

  it('gives it its conditions, the filters too', () => {
    expectTypeOf<{ status: 'planned'; 'board.name': { contains: string } }>().toExtend<ViewWhereOf<Meeting>>();
    expectTypeOf<ViewWhereOf<Meeting>>().toHaveProperty('attendee');
    expectTypeOf<{ status: 'gone' }>().not.toExtend<ViewWhereOf<Meeting>>();
  });

  it('is named by the data', () => {
    expectTypeOf<Data['domain']['kind']>().toEqualTypeOf<'domain'>();
  });
});

describe('the types', () => {
  it('give a record its values, and say which may be missing', () => {
    type Meeting = RecordOf<typeof meeting>;
    type Item = RecordOf<typeof agendaItem>;

    expectTypeOf<Meeting['title']>().toEqualTypeOf<string>();
    expectTypeOf<Meeting['board']>().toEqualTypeOf<ValueOf<typeof BoardId>>();
    expectTypeOf<Meeting['location']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Meeting['end']>().toEqualTypeOf<Temporal.PlainDateTime | undefined>();
    expectTypeOf<Item['duration']>().toEqualTypeOf<ValueOf<typeof ItemDuration>>();
    expectTypeOf<Item['recorded']>().toEqualTypeOf<boolean>();
    expectTypeOf<RecordOf<typeof membership>['role']>().toEqualTypeOf<ValueOf<typeof Role>>();
    expectTypeOf<ValueOf<typeof Role>>().toEqualTypeOf<'chair' | 'viceChair' | 'secretary' | 'member'>();
    expectTypeOf<RecordOf<typeof person>['boards']>().toEqualTypeOf<readonly ValueOf<typeof BoardId>[]>();
    expectTypeOf<Meeting['status']['is']>().toEqualTypeOf<'planned' | 'held' | 'cancelled'>();
    expectTypeOf<Extract<Meeting['status'], { is: 'held' }>['minutes']>().toEqualTypeOf<'draft' | 'approved'>();
    expectTypeOf(domain.entities.meeting.name).toEqualTypeOf<'meeting'>();
  });

  it('say that a restricted field may be hidden from a user', () => {
    type Seen = SeenRecordOf<typeof employee>;

    expectTypeOf<Seen['salary']>().toEqualTypeOf<number | undefined>();
    expectTypeOf<Seen['name']>().toEqualTypeOf<string>();
    expectTypeOf<Seen['hidden'][number]>().toEqualTypeOf<'salary' | 'bossPay'>();
    expectTypeOf<RecordOf<typeof employee>['salary']>().toEqualTypeOf<number>();
  });

  it('take the formulas of restricted fields for restricted ones', () => {
    const all = [
      formulas(company, department, {
        cost: sum(employee, 'department', 'salary'),
        people: count(employee, 'department'),
      }),
      formulas(company, employee, {
        bossPay: through('boss.salary'),
        yearly: derived(({ salary }) => (salary === undefined ? undefined : salary * 12)),
      }),
    ];

    expect(defineDomain({ model: company, timeZone: 'Europe/Berlin', formulas: all }).formulas['employee'])
      .toBeDefined();
  });

  it('find the mistakes', () => {
    // Never run: each line is an error of the compiler.
    expectTypeOf(mistakes).toBeFunction();
  });
});

const boardFormulas = {
  members: count(membership, 'board'),
  meetings: count(meeting, 'board'),
  nextMeeting: min(meeting, 'board', 'start'),
};

function mistakes(record: RecordOf<typeof meeting>) {
  const { status } = record;

  // Values
  // @ts-expect-error: a plain text is no id
  const plainId: ValueOf<typeof BoardId> = 'b1';
  // @ts-expect-error: another entity's id
  const otherId: ValueOf<typeof BoardId> = PersonId.of('p1');
  // @ts-expect-error: a plain number is no duration
  const plainNumber: ValueOf<typeof ItemDuration> = 5;
  // @ts-expect-error: no such role
  Role.of('chaire');

  // Fields
  // @ts-expect-error: an option with a typo
  text({ required: true, uniqe: true });
  // @ts-expect-error: a default that is no choice
  choice(['a', 'b'], { default: 'c' });
  // @ts-expect-error: a default of another type
  number({ default: '5' });
  // @ts-expect-error: a default without the time zone
  dateTime({ zone: true, default: Temporal.PlainDateTime.from('2027-01-01T10:00') });
  // @ts-expect-error: a value type's default of another type
  Role({ default: 'chaire' });
  // @ts-expect-error: a default whose state needs a value
  oneOf({ a: {}, b: { x: text({ required: true }) } }, { default: 'b' });
  // @ts-expect-error: an order by a field that is not there
  entity(id('x'), { fields: { parent: belongsTo(BoardId) }, order: 'parnt' });

  // States
  // @ts-expect-error: a state's field without asking for the state
  void status.minutes;
  // @ts-expect-error: a planned meeting has no minutes
  void (status.is === 'planned' && status.minutes);
  // @ts-expect-error: no such state
  void (status.is === 'hold');
  // @ts-expect-error: a state is missing in the switch
  const labelOf = (each: typeof status): string => {
    switch (each.is) {
      case 'planned':
        return '';

      case 'held':
        return '';
    }
  };

  // Formulas
  // @ts-expect-error: one is missing
  formulas(model, board, { ...boardFormulas });
  // @ts-expect-error: a value of another type
  formulas(model, board, { ...boardFormulas, chair: first(membership, 'board', 'board') });
  // @ts-expect-error: records that point to a person, not to a board
  formulas(model, board, { ...boardFormulas, chair: first(membership, 'person', 'person') });
  // @ts-expect-error: `first` may find none, the number of people is always there
  formulas(model, organization, { people: first(agendaItem, 'presenter', 'duration') });
  // @ts-expect-error: the sum of a text
  sum(agendaItem, 'meeting', 'title');
  // @ts-expect-error: a path with a typo
  formulas(model, membership, { organization: through('person.organisation'), email: through('person.email') });
  // @ts-expect-error: a path to a value of another type
  formulas(model, membership, { organization: through('person.name'), email: through('person.email') });
  // @ts-expect-error: a function that gives another type
  formulas(model, agendaItem, { recorded: derived(({ title }) => title) });
  // @ts-expect-error: a function that reads a field that is not there
  formulas(model, agendaItem, { recorded: derived(({ titel }) => titel === '') });
  // @ts-expect-error: the persons in place of the boards
  formulas(model, person, { boards: collect(membership, 'person', 'person'), roles: provided() });
  // @ts-expect-error: a condition on a role that is not there
  first(membership, 'board', 'person', { where: { role: 'chaire' } });
  // @ts-expect-error: a condition on a state that is not there
  min(meeting, 'board', 'start', { where: { status: 'plannd' } });
  // @ts-expect-error: entities without their formulas
  defineDomain({ model, timeZone: 'Europe/Berlin', formulas: [formulas(model, agendaItem, { recorded: provided() })] });
  // @ts-expect-error: no formulas at all
  defineDomain({ model, timeZone: 'Europe/Berlin' });

  // Paths and conditions
  // @ts-expect-error: a related record's field with a typo
  search(model, person, ['name', 'organization.nam']);
  // @ts-expect-error: a group's field with a typo
  search(model, organization, ['address.cty']);
  // @ts-expect-error: `own` with a typo
  filter(model, meeting, 'a', PersonId, ({ own, given }) => exists(membership, { board: own('bord'), person: given }));
  // @ts-expect-error: `own` of another type
  filter(model, meeting, 'a', PersonId, ({ own, given }) => exists(membership, { board: own('id'), person: given }));
  // @ts-expect-error: `given` of another type
  filter(model, meeting, 'a', BoardId, ({ own, given }) => exists(membership, { board: own('board'), person: given }));
  // @ts-expect-error: a condition on a field that is not there
  filter(model, meeting, 'a', PersonId, ({ given }) => exists(membership, { persn: given }));
  // @ts-expect-error: `from` with a typo
  choicesOf(model, agendaItem, { presenter: ({ from }) => exists(membership, { board: from('meeting.bord') }) });
  // @ts-expect-error: `from` of another type
  choicesOf(model, agendaItem, { section: ({ from }) => ({ meeting: from('section') }) });
  // @ts-expect-error: a field that is no relation
  choicesOf(model, agendaItem, { title: ({ own }) => exists(membership, { person: own('id') }) });
  // @ts-expect-error: a check of a field that is not there
  check(meeting, 'a', ['strt'], () => true);
  // @ts-expect-error: a check that reads a field it does not name
  check(meeting, 'a', ['start'], ({ title }) => title === '');

  // Restricted fields
  // @ts-expect-error: a restricted sum in an open field
  formulas(company, department, { cost: provided(), people: sum(employee, 'department', 'salary') });
  // @ts-expect-error: a restricted value in an open field
  formulas(company, employee, { bossPay: provided(), yearly: through('boss.salary') });
  // @ts-expect-error: a function that takes the salary for given
  formulas(company, employee, { bossPay: provided(), yearly: derived(({ salary }) => salary * 12) });
  // @ts-expect-error: an action that takes the salary for given
  action(employee, 'raise', { when: ({ salary }) => salary > 1 });

  return { plainId, otherId, plainNumber, labelOf };
}
