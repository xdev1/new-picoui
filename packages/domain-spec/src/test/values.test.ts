import { describe, expect, it } from 'vitest';

import { checkFields, date, group, id, list, number, oneOf, text, url, valueType } from '../main/index.js';
import { ItemDuration, PersonId, Role } from './board-manager.js';

describe('an id', () => {
  it('takes a text, and refuses anything else', () => {
    expect(PersonId.of('p1')).toBe('p1');
    expect(() => PersonId.of('')).toThrow(RangeError);
    expect(PersonId.parse('p1')).toEqual({ ok: true, value: 'p1' });
    expect(PersonId.parse(1)).toEqual({
      ok: false,
      error: { kind: 'invalid', problems: [{ field: '', code: 'type' }] },
    });
    expect(PersonId.parse(null)).toMatchObject({ ok: false, error: { problems: [{ code: 'required' }] } });
  });
});

describe('a value type', () => {
  it('checks its values', () => {
    expect(ItemDuration.of(15)).toBe(15);
    expect(() => ItemDuration.of(3)).toThrow('This is no "itemDuration": min.');
    expect(ItemDuration.parse(300)).toMatchObject({
      error: { problems: [{ field: '', code: 'max', params: { max: 240 } }] },
    });
    expect(ItemDuration.parse('15')).toMatchObject({ error: { problems: [{ code: 'type' }] } });
    expect(ItemDuration.parse(undefined)).toMatchObject({ error: { problems: [{ code: 'required' }] } });
    expect(Role.parse('chaire')).toMatchObject({ error: { problems: [{ code: 'choice' }] } });
  });

  it('takes a date as a text from outside', () => {
    const Birthday = valueType('birthday', date());

    expect(Birthday.parse('2000-02-29')).toEqual({ ok: true, value: Temporal.PlainDate.from('2000-02-29') });
    expect(Birthday.parse('2001-02-29')).toMatchObject({ error: { problems: [{ code: 'type' }] } });
  });

  it('is a field with its check, and the options of the place', () => {
    expect(Role({ required: true, default: 'member' })).toMatchObject({
      kind: 'choice',
      valueType: 'role',
      required: true,
      default: 'member',
      values: ['chair', 'viceChair', 'secretary', 'member'],
    });
    expect(ItemDuration()).toMatchObject({ kind: 'number', required: false, min: 5, format: 'minutes' });
  });
});

describe('the options every field has', () => {
  it('are a group\'s, a list\'s and a state\'s too', () => {
    const options = { readOnly: true, restricted: true } as const;

    for (
      const field of [group({ city: text() }, options), list({ city: text() }, options), oneOf({ a: {} }, options)]
    ) {
      expect(field).toMatchObject(options);
    }

    expect(text()).toMatchObject({ readOnly: false, restricted: false });
  });

  it('has several values only of a type over a choice', () => {
    const Percent = valueType('percent', number({ max: 100 }));

    // @ts-expect-error: several values of a type over no choice
    expect(() => Percent({ multiple: true })).toThrow('only a type over a choice');
  });
});

describe('the check of fields', () => {
  const fields = {
    name: text({ required: true, maxLength: 5 }),
    site: url(),
    even: number({ check: { notEven: (value) => value % 2 === 0 } }),
    roles: Role({ multiple: true, required: true }),
    address: group({ city: text({ required: true }) }),
    lines: list({ quantity: number({ min: 1 }) }, { maxItems: 2 }),
  };

  it('finds nothing where all is right', () => {
    expect(checkFields(fields, {
      name: 'Anna',
      site: 'https://example.org',
      even: 2,
      roles: ['chair'],
      address: { city: 'Berlin' },
      lines: [{ quantity: 1 }],
    })).toEqual([]);
  });

  it('names what is wrong by its path, one message for each field', () => {
    expect(checkFields(fields, {
      name: 'Annabella',
      site: 'example',
      even: 3,
      roles: [],
      address: {},
      lines: [{ quantity: 1 }, { quantity: 0 }, {}],
    })).toEqual([
      { field: 'name', code: 'maxLength', params: { max: 5 } },
      { field: 'site', code: 'url' },
      { field: 'even', code: 'notEven' },
      { field: 'roles', code: 'required' },
      { field: 'address.city', code: 'required' },
      { field: 'lines', code: 'maxItems', params: { max: 2 } },
      { field: 'lines.1.quantity', code: 'min', params: { min: 1 } },
    ]);
  });

  it('leaves out the fields it is told', () => {
    expect(checkFields({ name: fields.name }, {}, { skip: ['name'] })).toEqual([]);
  });
});

it('keeps the name of an id', () => {
  expect(id('board').name).toBe('board');
});
