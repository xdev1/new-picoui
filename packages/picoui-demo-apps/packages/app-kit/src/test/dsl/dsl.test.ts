import { describe, expect, expectTypeOf, it } from 'vitest';

import type { FindQuery, ParamsOf, RecordOf, ValuesOf } from '../../main/index.js';
import { defineApp, entity, entityModule, text } from '../../main/index.js';
import { agendaItem, app, cancel, meeting, membership, organization, person } from '../model.js';

describe('the types of the DSL', () => {
  it('types a form\'s values by its fields', () => {
    type Values = ValuesOf<(typeof organization)['fields']>;

    expectTypeOf<Values>().toEqualTypeOf<{
      readonly name: string;
      readonly address: {
        readonly street?: string;
        readonly city?: string;
        readonly country?: 'de' | 'fr' | 'us';
      };
      readonly website?: string;
    }>();
  });

  it('types a record with its computed values, its id, version and rights', () => {
    type Meeting = RecordOf<typeof meeting>;

    expectTypeOf<Meeting['start']>().toEqualTypeOf<Temporal.PlainDateTime>();
    expectTypeOf<Meeting['status']>().toEqualTypeOf<'planned' | 'held' | 'cancelled' | undefined>();
    expectTypeOf<Meeting['approved']>().toEqualTypeOf<boolean>();
    expectTypeOf<Meeting['items']>().toEqualTypeOf<number>();
    expectTypeOf<Meeting['id']>().toEqualTypeOf<string>();
    expectTypeOf<RecordOf<typeof person>['boards']>().toEqualTypeOf<readonly string[]>();
  });

  it('leaves the computed values out of a form', () => {
    expectTypeOf<ValuesOf<(typeof meeting)['fields']>>().not.toHaveProperty('items');
    expectTypeOf<ValuesOf<(typeof person)['fields']>>().not.toHaveProperty('boards');
  });

  it('makes a link an entity with its two sides', () => {
    expectTypeOf<ValuesOf<(typeof membership)['fields']>>().toEqualTypeOf<{
      readonly board: string;
      readonly person: string;
      readonly role: 'chair' | 'member';
    }>();
  });

  it('types an action\'s parameters', () => {
    expectTypeOf<ParamsOf<typeof cancel>>().toEqualTypeOf<{ readonly reason: string }>();
  });

  it('types a query by the fields\' types', () => {
    const query: FindQuery<typeof meeting> = {
      where: { title: { contains: 'x' }, status: { in: ['planned'] }, attendee: 'p1' },
      sort: [{ field: 'start', direction: 'desc' }],
    };

    // @ts-expect-error A text has no range.
    const wrong: FindQuery<typeof meeting> = { where: { title: { min: 'a' } } };

    // @ts-expect-error No such field.
    const unknown: FindQuery<typeof organization> = { where: { size: 3 } };

    const nested: FindQuery<typeof organization> = { where: { 'address.city': { startsWith: 'B' } } };

    expect([query, wrong, unknown, nested]).toHaveLength(4);
  });
});

describe('the DSL at run time', () => {
  it('fills in the defaults of a field', () => {
    expect(organization.fields.name).toMatchObject({ kind: 'text', presence: 'required', unique: true });
    expect(organization.fields.website).toMatchObject({ presence: 'optional', computed: false, readOnly: false });
    expect(meeting.fields.items).toMatchObject({ kind: 'count', computed: true, via: 'meeting' });
  });

  it('searches in the fields of text', () => {
    expect(organization.search).toEqual(['name', 'website']);
  });

  it('gives a link its two sides, deleted with either record', () => {
    expect(membership.link).toEqual(['board', 'person']);
    expect(membership.fields.board).toMatchObject({ kind: 'belongsTo', presence: 'required', onDelete: 'cascade' });
  });

  it('keeps an action\'s entity among the ones it changes', () => {
    expect(cancel.changes).toEqual([meeting]);
    expect(cancel.target).toBe('one');
  });

  it('reads a module\'s sort', () => {
    expect(app.modules['meetings']).toMatchObject({ list: { sort: { field: 'start', direction: 'desc' } } });
    expect(app.modules['organizations']).toMatchObject({ list: { sort: { field: 'name', direction: 'asc' } } });
  });

  it('gives a module without a form every field that is edited', () => {
    expect(app.modules['boards']).toMatchObject({ form: ['name', 'description'] });
  });

  it('refuses a count by a field that does not point back', () => {
    const lost = entity('lost', { fields: { name: text() }, title: 'name' });
    const broken = entity('broken', {
      fields: { name: text(), items: { ...agendaItem.fields.title, kind: 'count', target: () => lost, via: 'x' } },
      title: 'name',
    });

    expect(() => defineApp({ title: '', modules: { broken: entityModule(broken, { list: { columns: [] } }) } }))
      .toThrow('the count "items"');
  });
});
