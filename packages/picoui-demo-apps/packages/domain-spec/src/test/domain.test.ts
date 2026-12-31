import { afterEach, describe, expect, it, vi } from 'vitest';

import { belongsTo, checkRecord, defineDomain, defineModel, entity, id, link, oneOf, text } from '../main/index.js';
import { BoardId, computedFields, domain, meeting, membership, model, PersonId } from './board-manager.js';

const timeZone = 'Europe/Berlin';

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
      where: { status: 'planned', start: { from: 'today' } },
    });
  });

  it('has its conditions as data', () => {
    expect(JSON.parse(JSON.stringify(domain.filters['meeting']?.['attendee']?.condition))).toEqual({
      kind: 'exists',
      entity: 'membership',
      where: { board: { ref: 'own', path: 'board' }, person: { ref: 'given' } },
    });
    expect(domain.choices['agendaItem']?.['section']).toEqual({
      kind: 'where',
      where: { meeting: { ref: 'from', path: 'meeting' } },
    });
    expect(domain.choices['membership']?.['person']).toMatchObject({ kind: 'not', condition: { kind: 'exists' } });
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

  it('knows the business\'s day', () => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockImplementation((zone) =>
      Temporal.Instant.from('2027-01-01T23:30:00Z').toZonedDateTimeISO(zone ?? 'UTC').toPlainDate()
    );

    expect(domain.today().toString()).toBe('2027-01-02');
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
    expect(() => link(id('a'), { between: { a: BoardId, b: PersonId, c: id('c') } })).toThrow('between two records');
  });

  it('has two entities of a name, or a relation to none', () => {
    const a = entity(id('a'), { fields: { name: text() } });
    const b = entity(id('b'), { fields: { state: oneOf({ open: { other: belongsTo(id('c')) } }) } });

    expect(() => defineModel([a, a])).toThrow('Two entities are named "a"');
    expect(() => defineModel([b])).toThrow('"state.other" points to "c"');
  });

  it('has a computed field without a formula, or formulas twice', () => {
    const [first, ...rest] = computedFields;
    const all = (...given: typeof computedFields) => () => defineDomain({ model, timeZone, formulas: given });

    expect(all(...rest)).toThrow('"people" has no formula');
    expect(all(...computedFields, ...(first === undefined ? [] : [first]))).toThrow(
      'There are two: formulas of "organization"',
    );
  });

  it('has a time zone that is none', () => {
    const plain = defineModel([entity(id('a'), { fields: { name: text() } })]);

    expect(() => defineDomain({ model: plain, timeZone: 'Europe/Berlinn' })).toThrow(RangeError);
  });
});
