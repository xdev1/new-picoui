import { describe, expect, it } from 'vitest';

import { createFormCore } from '../../main/form/form-core.js';
import { leavesOf } from '../../main/form/leaves.js';
import { choice, date, fields, group, number, text } from '../../main/index.js';

const signup = fields({
  name: text({ required: true, minLength: 2 }),
  age: number({ min: 18, max: 99 }),
  born: date(),
  plan: choice(['free', 'pro'], { default: 'free' }),
  nickname: text({ check: (value) => (value === 'admin' ? 'nicknameTaken' : undefined) }),
  address: group(fields({ street: text({ required: true }), city: text({ required: true }) })),
});

const core = (initial: Readonly<Record<string, unknown>> = {}) => createFormCore(leavesOf(signup), initial, 'UTC');

describe('the form engine', () => {
  it('has a field per leaf, a group\'s by their paths', () => {
    expect(core().leaves.map((leaf) => leaf.path)).toEqual([
      'name',
      'age',
      'born',
      'plan',
      'nickname',
      'address.street',
      'address.city',
    ]);
  });

  it('shows the values as picoui\'s fields have them', () => {
    const form = core({ born: Temporal.PlainDate.from('2001-02-03'), address: { city: 'Rome' } });

    expect(form.value('name')).toBe('');
    expect(form.value('age')).toBeNull();
    expect(form.value('born')).toBe('2001-02-03');
    expect(form.value('address.city')).toBe('Rome');
  });

  it('shows a message only once the field is left, or the form submitted', () => {
    const form = core();

    form.change('name', 'A');
    expect(form.message('name')).toBeUndefined();

    form.blur('name');
    expect(form.message('name')).toEqual({ message: { key: 'textMin', params: { count: 2 } }, visible: true });

    form.change('age', 20);
    form.blur('age');
    form.change('age', 12);
    expect(form.message('age')?.visible).toBe(false);

    expect(form.attempt()).toEqual({ valid: false, first: 'name' });
    expect(form.message('age')?.visible).toBe(true);
  });

  it('checks the limits, the app\'s own rule, and a group all or nothing', () => {
    const form = core({ name: 'Ada' });

    expect(form.valid()).toBe(true);

    form.change('age', 12);
    form.change('nickname', 'admin');
    form.change('address.city', 'Rome');
    form.attempt();

    expect(form.message('age')?.message).toEqual({ key: 'numberBetween', params: { min: 18, max: 99 } });
    expect(form.message('nickname')?.message).toEqual({ key: 'nicknameTaken' });
    expect(form.message('address.street')?.message).toEqual({ key: 'required' });
  });

  it('gives the typed values', () => {
    const form = core({ name: 'Ada' });

    form.change('born', '2001-02-03');
    form.change('address.city', 'Rome');
    form.change('address.street', 'Via Appia');

    expect(form.typed()).toEqual({
      name: 'Ada',
      born: Temporal.PlainDate.from('2001-02-03'),
      plan: 'free',
      address: { street: 'Via Appia', city: 'Rome' },
    });
  });

  it('knows whether a value differs from its start, a change back not counted', () => {
    const form = core({ name: 'Ada' });

    form.change('name', 'Bob');
    expect(form.changed()).toBe(true);

    form.change('name', 'Ada');
    expect(form.changed()).toBe(false);
  });

  it('shows the backend\'s messages until the field is changed', () => {
    const form = core({ name: 'Ada' });

    form.refuse({ name: { key: 'unique' } }, { key: 'conflict' });
    expect(form.message('name')).toEqual({ message: { key: 'unique' }, visible: true });
    expect(form.formMessage()).toEqual({ key: 'conflict' });

    form.change('name', 'Adam');
    expect(form.message('name')).toBeUndefined();
    expect(form.formMessage()).toBeUndefined();
  });
});
