import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createFormStore, fieldRulesOf } from '../../main/wrappers/form-validation.js';

const schema = z.object({
  name: z.string().min(2, 'At least 2 characters.').max(50),
  email: z.email('Not an email address.').optional(),
  age: z.number().min(18, 'You must be 18.').nullable(),
  terms: z.literal(true, 'Please accept the terms.'),
  tags: z.array(z.string()).min(1, 'Choose a tag.'),
  more: z.array(z.string()),
  role: z.enum(['chair', 'member']).default('member'),
  count: z.int().positive(),
  address: z.object({ city: z.string() }),
});

const storeOf = (onSubmit = vi.fn(), initial: unknown = {}) =>
  createFormStore({ schema, initial, onSubmit, valueMissing: () => 'Please fill in this field.' });

const tick = () => new Promise((resolve) => setTimeout(resolve));

describe('fieldRulesOf', () => {
  it('reads each field\'s kind, start value and rules from the JSON Schema, nested objects by their paths', () => {
    const fields = fieldRulesOf(schema);

    expect([...fields.keys()]).toEqual([
      'name',
      'email',
      'age',
      'terms',
      'tags',
      'more',
      'role',
      'count',
      'address.city',
    ]);
    expect(fields.get('name')).toEqual({
      kind: 'string',
      nullable: false,
      start: '',
      required: true,
      minLength: 2,
      maxLength: 50,
    });
    expect(fields.get('email')).toMatchObject({ kind: 'string', required: false });
    expect(fields.get('age')).toEqual({ kind: 'number', nullable: true, start: null, required: false, min: 18 });
    expect(fields.get('terms')).toMatchObject({ kind: 'boolean', start: false, required: true });
    expect(fields.get('tags')).toMatchObject({ kind: 'array', start: [], required: true });
    expect(fields.get('more')).toMatchObject({ kind: 'array', required: false });
    expect(fields.get('role')).toMatchObject({ kind: 'string', start: 'member', required: false });
    expect(fields.get('count')).toEqual({ kind: 'number', nullable: false, start: null, required: true });
    expect(fields.get('address.city')).toMatchObject({ kind: 'string', required: true });
  });

  it('reads a schema once', () => {
    expect(fieldRulesOf(schema)).toBe(fieldRulesOf(schema));
  });
});

describe('createFormStore', () => {
  it('starts with the initial values, else the defaults, else empty, and shows no message', async () => {
    const store = storeOf(vi.fn(), { name: 'Jane', address: { city: 'Graz' } });

    await tick();

    const { values, errors, valid } = store.snapshot();

    expect(Object.fromEntries(values)).toEqual({
      'name': 'Jane',
      'email': '',
      'age': null,
      'terms': false,
      'tags': [],
      'more': [],
      'role': 'member',
      'count': null,
      'address.city': 'Graz',
    });
    expect(errors.size).toBe(0);
    expect(valid).toBe(false);
  });

  it('shows a field\'s message after the user left it changed, then follows the value', async () => {
    const store = storeOf();

    store.setValue('name', 'J');
    await tick();
    expect(store.snapshot().errors.has('name')).toBe(false);

    store.blur('name');
    expect(store.snapshot().errors.get('name')).toBe('At least 2 characters.');

    store.setValue('name', 'Jane');
    await tick();
    expect(store.snapshot().errors.has('name')).toBe(false);
  });

  it('does not show a message when the user left a field unchanged', async () => {
    const store = storeOf();

    await tick();
    store.blur('name');

    expect(store.snapshot().errors.size).toBe(0);
  });

  it('gives an empty required field the provider\'s text; an empty optional one is valid', async () => {
    const store = storeOf();

    store.setValue('name', 'J');
    store.setValue('name', '');
    store.setValue('email', 'x');
    store.setValue('email', '');
    store.blur('name');
    store.blur('email');
    await tick();

    expect(store.snapshot().errors.get('name')).toBe('Please fill in this field.');
    expect(store.snapshot().errors.has('email')).toBe(false);
  });

  it('shows every message on a submit, and does not call onSubmit while invalid', async () => {
    const onSubmit = vi.fn();
    const store = storeOf(onSubmit);

    expect(await store.submit()).toEqual({ ok: false });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(Object.fromEntries(store.snapshot().errors)).toEqual({
      'name': 'Please fill in this field.',
      'terms': 'Please accept the terms.',
      'tags': 'Choose a tag.',
      'count': 'Please fill in this field.',
      'address.city': 'Please fill in this field.',
    });
  });

  it('calls onSubmit with the checked values, and takes the server\'s messages', async () => {
    const onSubmit = vi.fn(async () => ({ fieldErrors: { name: 'Taken.' }, formError: 'Not saved.' }));
    const store = storeOf(onSubmit, { name: 'Jane', terms: true, tags: ['a'], count: 2, address: { city: 'Graz' } });

    const outcome = store.submit();

    expect(await outcome).toEqual({ ok: false, error: 'Not saved.' });
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Jane',
      age: null,
      terms: true,
      tags: ['a'],
      more: [],
      role: 'member',
      count: 2,
      address: { city: 'Graz' },
    });
    expect(store.snapshot().errors.get('name')).toBe('Taken.');
    expect(store.snapshot().formError).toBe('Not saved.');

    store.setValue('name', 'Joan');
    expect(store.snapshot().errors.has('name')).toBe(false);
  });

  it('is submitting while onSubmit runs, and its thrown error is the form\'s', async () => {
    let fail: (error: Error) => void = () => {};
    const store = storeOf(
      vi.fn(() => new Promise<void>((_resolve, reject) => (fail = reject))),
      { name: 'Jane', terms: true, tags: ['a'], count: 2, address: { city: 'Graz' } },
    );

    const outcome = store.submit();

    await tick();
    expect(store.snapshot().submitting).toBe(true);
    expect(await store.submit()).toEqual({ ok: false });

    fail(new Error('Offline.'));

    expect(await outcome).toEqual({ ok: false, error: 'Offline.' });
    expect(store.snapshot().submitting).toBe(false);
    expect(store.snapshot().formError).toBe('Offline.');
  });

  it('knows whether a value differs from its start value, and resets', async () => {
    const store = storeOf();

    expect(store.isDirty()).toBe(false);

    store.setValue('tags', ['a']);
    store.blur('tags');
    expect(store.isDirty()).toBe(true);

    store.setValue('tags', []);
    expect(store.isDirty()).toBe(false);

    store.setValue('name', 'J');
    store.blur('name');
    await tick();
    store.reset();
    await tick();

    expect(store.isDirty()).toBe(false);
    expect(store.snapshot().values.get('name')).toBe('');
    expect(store.snapshot().errors.size).toBe(0);
  });

  it('puts an issue without a field on the form, after a submit', async () => {
    const store = createFormStore({
      schema: z.object({ a: z.string(), b: z.string() }).refine(({ a, b }) => a === b, 'Not the same.'),
      initial: { a: 'x', b: 'y' },
      onSubmit: vi.fn(),
      valueMissing: () => 'Missing.',
    });

    await tick();
    expect(store.snapshot().formError).toBe('');

    expect(await store.submit()).toEqual({ ok: false });
    expect(store.snapshot().formError).toBe('Not the same.');
  });
});
