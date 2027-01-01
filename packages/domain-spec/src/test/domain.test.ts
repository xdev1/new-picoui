import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  and,
  checkRecord,
  choice,
  computed,
  count,
  date,
  defineDomain,
  defineModel,
  domainFor,
  entity,
  group,
  id,
  link,
  list,
  number,
  oneOf,
  partOf,
  provided,
  refersTo,
  sum,
  text,
  through,
} from '../main/index.js';
import { conditionToJson } from '../main/wire/codec.js';
import { BoardId, computedFields, domain, meeting, membership, model, PersonId } from './board-manager.js';

afterEach(() => vi.restoreAllMocks());

describe('the domain of the board manager', () => {
  it('has everything by its entity', () => {
    expect(domain.entities.meeting).toBe(meeting);
    expect(Object.keys(domain.actions['meeting'] ?? {})).toEqual(['cancel', 'markHeld', 'approveMinutes']);
    expect(domain.search['person']).toEqual(['name', 'email', 'organization.name']);
    expect(domain.formulas['board']?.['nextMeeting']).toEqual({
      kind: 'min',
      entity: 'meeting',
      by: 'board',
      of: 'start',
      where: {
        kind: 'and',
        conditions: [
          { kind: 'compare', path: 'status', operator: 'equals', with: { kind: 'values', values: ['planned'] } },
          { kind: 'compare', path: 'start', operator: 'atLeast', with: { kind: 'today' } },
        ],
      },
    });
  });

  it('lets nothing restricted out by a computed field', () => {
    const TeamId = id('team');
    const EmployeeId = id('employee');
    const team = entity(TeamId, { fields: { name: text(), total: computed(number({ required: true })) } });
    const employee = entity(EmployeeId, {
      fields: {
        team: refersTo(TeamId),
        boss: refersTo(EmployeeId, { onDelete: 'clear' }),
        salary: number({ restricted: true }),
        bossSalary: computed(number()),
      },
    });
    const company = defineModel([team, employee]);
    const { formulas } = domainFor(company);
    const of = (total: unknown, bossSalary: unknown = provided()) => () =>
      defineDomain({
        model: company,
        formulas: [formulas(team, { total } as never), formulas(employee, { bossSalary } as never)],
      } as never);

    expect(of(count(employee, 'team'))).not.toThrow();
    expect(of(sum(employee, 'team', 'salary'))).toThrow(
      'The formula "total" of "team" reads the restricted "employee.salary": it has to be restricted too.',
    );
    expect(of(count(employee, 'team', { where: { salary: { min: 5 } } }))).toThrow('restricted "employee.salary"');
    expect(of(count(employee, 'team'), through('boss.salary'))).toThrow('The formula "bossSalary" of "employee"');
  });

  it('has its conditions as data', () => {
    expect(JSON.parse(JSON.stringify(domain.filters['meeting']?.['attendee']?.condition))).toEqual({
      kind: 'exists',
      entity: 'membership',
      where: {
        kind: 'and',
        conditions: [
          { kind: 'compare', path: 'board', operator: 'equals', with: { kind: 'ref', ref: 'own', path: 'board' } },
          { kind: 'compare', path: 'person', operator: 'equals', with: { kind: 'given' } },
        ],
      },
    });
    expect(domain.choices['agendaItem']?.['section']).toEqual({
      kind: 'compare',
      path: 'meeting',
      operator: 'equals',
      with: { kind: 'ref', ref: 'from', path: 'meeting' },
    });
    expect(domain.choices['membership']?.['person']).toMatchObject({ kind: 'not', condition: { kind: 'exists' } });
  });

  it('knows a combination of conditions that another copy of the package made', () => {
    const mark = Symbol.for('domain-spec.condition');
    const other = Object.defineProperty({ kind: 'or', conditions: [] }, mark, { value: true });

    expect(conditionToJson(other)).toEqual({ kind: 'or', conditions: [] });
    expect(conditionToJson(and({ kind: 'x' }))).toEqual({
      kind: 'and',
      conditions: [{ kind: 'where', where: { kind: 'x' } }],
    });
    // Conditions by field, of which one is named `kind`.
    expect(conditionToJson({ kind: 'or', conditions: [] })).toEqual({
      kind: 'where',
      where: { kind: 'or', conditions: [] },
    });
  });

  it('has a link with its two records first, which go with it', () => {
    expect(membership.link).toEqual(['board', 'person']);
    expect(Object.keys(membership.fields)).toEqual(['board', 'person', 'role', 'since', 'organization', 'email']);
    expect(membership.fields.board).toMatchObject({ target: 'board', required: true, onDelete: 'cascade' });
  });

  it('checks several fields only when all have a value and none is wrong', () => {
    const start = Temporal.PlainDateTime.from('2027-01-10T03:00');
    const values = { board: 'b1', status: { is: 'planned' }, duration: 0, sections: 0, items: 0, documents: 0 };

    expect(checkRecord(domain, meeting, { ...values, title: 'x', start })).toEqual([{
      field: 'start',
      code: 'notAtNight',
    }]);
    expect(checkRecord(domain, meeting, { ...values, title: 'x', start: start.add({ hours: 6 }) })).toEqual([]);
    expect(checkRecord(domain, meeting, { ...values, start })).toEqual([{ field: 'title', code: 'required' }]);
  });
});

describe('the order of an entity\'s records', () => {
  it('is its own, or a field\'s, for an entity and a link alike', () => {
    expect(entity(id('a'), { fields: { name: text() }, sort: 'name' })).toMatchObject({ sort: 'name' });
    expect(link(id('a'), { between: { board: BoardId, person: PersonId }, order: 'board' })).toMatchObject({
      order: 'board',
    });
  });
});

describe('a relation', () => {
  const FolderId = id('folder');

  it('is a part, which goes with its whole and has one where nothing else is said', () => {
    expect(partOf(FolderId)).toMatchObject({ kind: 'relation', target: 'folder', required: true, onDelete: 'cascade' });
    expect(partOf(FolderId, { required: false, unique: true })).toMatchObject({
      required: false,
      unique: true,
      onDelete: 'cascade',
    });
    // Whatever it is given: a part of one record, which goes with it.
    expect(partOf(FolderId, { multiple: true, onDelete: 'clear' } as never)).toMatchObject({
      multiple: false,
      onDelete: 'cascade',
    });
  });

  it('is a reference, which lives on its own', () => {
    expect(refersTo(FolderId)).toMatchObject({
      kind: 'relation',
      target: 'folder',
      required: false,
      onDelete: 'restrict',
    });
    expect(refersTo(FolderId, { onDelete: 'clear' })).toMatchObject({ required: false, onDelete: 'clear' });
    expect(refersTo(FolderId, { required: true, onDelete: 'restrict' })).toMatchObject({ required: true });
  });

  it('is either for an order, and a tree of parts has a root', () => {
    const folder = entity(FolderId, {
      fields: { name: text(), parent: partOf(FolderId, { required: false }) },
      order: 'parent',
    });

    expect(folder).toMatchObject({ order: 'parent' });
    expect(() => defineModel([folder])).not.toThrow();
  });
});

describe('a wrong description', () => {
  it('names a record\'s own name, or `is` in a state', () => {
    expect(() => entity(id('a'), { fields: { version: text() } })).toThrow('no field is named "version"');
    expect(() => oneOf({ is: {} })).toThrow('"is"');
    expect(() => oneOf({ open: { is: text() } })).toThrow('"is"');
  });

  it('has an order by no relation, or a link of three', () => {
    expect(() => entity(id('a'), { fields: { name: text() }, order: 'name' })).toThrow('no relation');
    expect(() => entity(id('a'), { fields: { name: text() }, sort: 'nam' as 'name' })).toThrow('no field of it');
    expect(() => link(id('a'), { between: { a: BoardId, b: PersonId }, sort: 'c' as 'a' })).toThrow('no field of it');
    expect(() => link(id('a'), { between: { a: BoardId, b: PersonId, c: id('c') } })).toThrow('between two records');
  });

  it('says something about an entity that is not the model\'s', () => {
    const { search, action } = domainFor(defineModel([entity(id('a'), { fields: { name: text() } })]));

    expect(() => search(meeting, ['title'])).toThrow('"meeting" is no entity of the model');
    expect(() => action(meeting, 'cancel')).toThrow('"meeting" is no entity of the model');
  });

  it('names a check or an error like a built-in code, or twice', () => {
    const a = entity(id('a'), { fields: { name: text({ check: { short: (value) => value.length < 5 } }) } });
    const plain = defineModel([a]);
    const wrong = defineModel([entity(id('a'), { fields: { name: text({ check: { required: () => true } }) } })]);

    expect(defineDomain({ model: plain, errors: ['busy'] }).codes).toEqual(
      expect.arrayContaining(['required', 'unique', 'short', 'busy']),
    );
    expect(() => defineDomain({ model: wrong })).toThrow('"required" is a built-in code');
    expect(() => defineDomain({ model: plain, errors: ['min'] })).toThrow('"min" is a built-in code');
    expect(() => defineDomain({ model: plain, errors: ['short'] })).toThrow('two: the code "short"');
    expect(() => defineDomain({ model: plain, errors: ['busy', 'busy'] })).toThrow('two: the code "busy"');
  });

  it('has two entities of a name, or a relation to none', () => {
    const a = entity(id('a'), { fields: { name: text() } });
    const b = entity(id('b'), { fields: { state: oneOf({ open: { other: refersTo(id('c')) } }) } });

    expect(() => defineModel([a, a])).toThrow('Two entities are named "a"');
    expect(() => defineModel([b])).toThrow('"state.other" points to "c"');
  });

  it('has a computed field without a formula, or formulas twice', () => {
    const [first, ...rest] = computedFields;
    const all = (...given: typeof computedFields) => () => defineDomain({ model, formulas: given });

    expect(all(...rest)).toThrow('"people" has no formula');
    expect(all(...computedFields, ...(first === undefined ? [] : [first]))).toThrow(
      'There are two: formulas of "organization"',
    );
  });

  it('has a name that is none', () => {
    const { action, check, filter } = domainFor(model);

    expect(() => id('a.b')).toThrow('The entity "a.b": a name has letters');
    expect(() => entity(id('a'), { fields: { 'first.name': text() } })).toThrow('the field "first.name"');
    expect(() => entity(id('a'), { fields: { address: group({ 'zip code': text() }) } })).toThrow('"zip code"');
    expect(() => action(meeting, 'cancel:all')).toThrow('The action "cancel:all"');
    expect(() => filter(meeting, 'of.person', PersonId, () => ({}))).toThrow('The filter "of.person"');
    expect(() => check(meeting, '', ['title'], () => true)).toThrow('The check ""');
  });

  it('has a name that every object has', () => {
    const { action, check, filter } = domainFor(model);

    for (const name of ['constructor', 'toString', 'valueOf', 'hasOwnProperty']) {
      const told = `"${name}": every object of JavaScript has that name already`;

      expect(() => id(name)).toThrow(told);
      expect(() => entity(id('a'), { fields: { [name]: text() } })).toThrow(told);
      expect(() => entity(id('a'), { fields: { address: group({ [name]: text() }) } })).toThrow(told);
      expect(() => action(meeting, name)).toThrow(told);
      expect(() => filter(meeting, name, PersonId, () => ({}))).toThrow(told);
      expect(() => check(meeting, name, ['title'], () => true)).toThrow(told);
    }
  });

  it('keeps several records in one relation, which a link is for', () => {
    const several = refersTo(BoardId, { multiple: true });
    const told = 'points to several records. Many to many is a `link`.';

    expect(() => entity(id('a'), { fields: { boards: several } })).toThrow(`"boards" ${told}`);
    expect(() => entity(id('a'), { fields: { lines: list({ boards: several }) } })).toThrow(`"lines.boards" ${told}`);
    // Worked out of the links, and an action's parameter: neither is kept.
    expect(() => entity(id('a'), { fields: { boards: computed(several) } })).not.toThrow();
    expect(() => domainFor(model).action(meeting, 'invite', { params: { boards: several } })).not.toThrow();
  });

  it('says within a group, a list or a state what only a field of the record is', () => {
    const within = (field: ReturnType<typeof text>) => [
      () => entity(id('a'), { fields: { address: group({ city: field }) } }),
      () => entity(id('a'), { fields: { lines: list({ city: field }) } }),
      () => entity(id('a'), { fields: { state: oneOf({ open: { city: field } }) } }),
    ];

    for (const make of within(text({ restricted: true }) as never)) {
      expect(make).toThrow('.city" is `restricted`, which only a field of the record itself is');
    }

    for (const make of within(text({ unique: true }))) {
      expect(make).toThrow('.city" is `unique`');
    }

    for (const make of within(computed(text()) as never)) {
      expect(make).toThrow('.city" is computed');
    }

    // A read-only field and a default are a field's within, too.
    expect(() => entity(id('a'), { fields: { address: group({ city: text({ readOnly: true, default: 'x' }) }) } }))
      .not.toThrow();
  });

  it('says what becomes of a record with another one where no record keeps the relation as its own', () => {
    const FolderId = id('folder');
    const part = partOf(FolderId) as never;
    const cleared = refersTo(FolderId, { onDelete: 'clear' }) as never;
    const a = (field: ReturnType<typeof text>) => () => entity(id('a'), { fields: { folder: field } });
    const within = (field: ReturnType<typeof text>) => [
      a(group({ folder: field }) as never),
      a(list({ folder: field }) as never),
      a(oneOf({ open: { folder: field } }) as never),
    ];
    const { action } = domainFor(model);

    for (const make of within(part)) {
      expect(make).toThrow(
        'The entity "a": "folder.folder" is within another field, so it is no part of another record (`partOf`).',
      );
    }

    for (const make of within(cleared)) {
      expect(make).toThrow('"folder.folder" is within another field, so nothing clears it (`onDelete`).');
    }

    expect(a(computed(part) as never)).toThrow('"folder" is computed, so it is no part of another record (`partOf`).');
    expect(a(computed(cleared) as never)).toThrow('"folder" is computed, so nothing clears it (`onDelete`).');
    expect(() => action(meeting, 'file', { params: { folder: part } })).toThrow(
      'The action "file": "folder" is kept in no record, so it is no part of another record (`partOf`).',
    );
    expect(() => action(meeting, 'file', { result: { folder: cleared } })).toThrow(
      'The action "file": "folder" is kept in no record, so nothing clears it (`onDelete`).',
    );

    // A reference is one everywhere.
    const reference = refersTo(FolderId) as never;

    expect(() => [...within(reference), a(computed(reference) as never)].map((make) => make())).not.toThrow();
    expect(() => action(meeting, 'file', { params: { folder: reference }, result: { folder: reference } })).not
      .toThrow();
  });

  it('clears a relation that is required', () => {
    const boss = refersTo(id('a'), { required: true, onDelete: 'clear' } as never);

    expect(() => defineModel([entity(id('a'), { fields: { boss } })])).toThrow(
      'The entity "a": "boss" is required, so nothing clears it (`onDelete`).',
    );
  });

  it('has limits that leave no value, a value twice, or a default that is none', () => {
    const a = (field: ReturnType<typeof text>) => () => entity(id('a'), { fields: { name: field } });

    expect(a(number({ min: 5, max: 1 }) as never)).toThrow('"name" has a `min` above its `max`');
    expect(a(text({ minLength: 5, maxLength: 1 }))).toThrow('a `minLength` above its `maxLength`');
    expect(a(list({ x: text() }, { minItems: 2, maxItems: 1 }) as never)).toThrow('a `minItems` above its `maxItems`');
    expect(a(choice(['x', 'x']) as never)).toThrow('"name" has a value twice');
    expect(a(number({ max: 10, default: 50 }) as never)).toThrow('the default of "name" is no value of it (max)');
    expect(a(text({ default: 'abc', check: { short: (value) => value.length < 3 } }))).toThrow('(short)');
    expect(a(group({ size: number({ min: 1, default: 0 }) }) as never)).toThrow('the default of "name.size"');
    expect(() => domainFor(model).action(meeting, 'move', { params: { to: number({ min: 1, default: 0 }) } })).toThrow(
      'The action "move": the default of "to"',
    );
    expect(a(date({ default: Temporal.PlainDate.from('2027-01-01') }) as never)).not.toThrow();
  });

  it('has a field of another kind in two states', () => {
    const states = (by: ReturnType<typeof text>) => () =>
      entity(id('a'), { fields: { state: oneOf({ held: { by: text() }, cancelled: { by } }) } });

    expect(states(number() as never)).toThrow('"state.by" is another kind of field in two states');
    expect(states(text({ required: true }))).not.toThrow();
  });

  it('has a formula that is computed from itself', () => {
    const [AId, BId] = [id('a'), id('b')];
    const a = entity(AId, { fields: { total: computed(number({ required: true })) } });
    const b = entity(BId, { fields: { a: refersTo(AId), part: computed(number()), size: number() } });
    const both = defineModel([a, b]);
    const { formulas } = domainFor(both);
    const domainOf = (part: Parameters<typeof formulas<typeof b>>[1]['part']) => () =>
      defineDomain({
        model: both,
        formulas: [formulas(a, { total: sum(b, 'a', 'part') }), formulas(b, { part })],
      });

    expect(domainOf(through('a.total'))).toThrow('A formula is computed from itself: a.total → b.part → a.total.');
    expect(domainOf(through('size'))).not.toThrow();
    expect(() =>
      defineDomain({
        model: both,
        formulas: [
          formulas(a, { total: count(b, 'a', { where: { part: { min: 1 } } }) }),
          formulas(b, { part: through('a.total') }),
        ],
      })
    ).toThrow('computed from itself');
  });
});
