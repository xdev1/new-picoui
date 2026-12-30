import { act, renderHook } from '@testing-library/react';
import { DataError, fields, number, password, text } from 'domain-spec';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import { organization } from '../../../../../domain-spec/src/test/model.js';
import type { FormBinding } from '../../../main/form/form.js';
import { useForm } from '../../../main/index.js';

const login = fields({ username: text({ required: true }), password: password({ required: true }), pin: number() });

describe('useForm', () => {
  it('types the bindings by the fields', () => {
    const { result } = renderHook(() => useForm(login));

    expectTypeOf(result.current.field.username).toEqualTypeOf<FormBinding<string>>();
    expectTypeOf(result.current.field.pin).toEqualTypeOf<FormBinding<number | null>>();
    expectTypeOf(result.current.values()).toEqualTypeOf<
      { readonly username: string; readonly password: string; readonly pin?: number | undefined } | undefined
    >();
  });

  it('binds the fields: the value, the label, the required mark', () => {
    const { result } = renderHook(() => useForm(login, { labels: 'login' }));

    expect(result.current.field.username).toMatchObject({
      value: '',
      name: 'username',
      label: 'Username',
      required: true,
    });

    act(() => result.current.field.username.onChange('ada'));

    expect(result.current.field.username.value).toBe('ada');
  });

  it('submits the typed values of a valid form', async () => {
    const submit = vi.fn();
    const { result } = renderHook(() => useForm(login, { submit }));

    act(() => {
      result.current.field.username.onChange('ada');
      result.current.field.password.onChange('secret');
    });

    const outcome = await act(() => result.current.requestSubmit());

    expect(outcome).toEqual({ ok: true });
    expect(submit).toHaveBeenCalledWith({ username: 'ada', password: 'secret' });
  });

  it('does not submit an invalid form, and shows why', async () => {
    const submit = vi.fn();
    const { result } = renderHook(() => useForm(login, { submit }));

    const outcome = await act(() => result.current.requestSubmit());

    expect(outcome).toEqual({ ok: false });
    expect(submit).not.toHaveBeenCalled();
    expect(result.current.field.username.error).toBe('Please fill out this field.');
  });

  it('shows the backend\'s messages on the fields of an entity', async () => {
    const submit = () => {
      throw new DataError('invalid', { fields: { name: { key: 'unique' } } });
    };
    const { result } = renderHook(() => useForm(organization, { initial: { name: 'Acme' }, submit }));

    expect(result.current.field.name.label).toBe('Name');
    expect(result.current.field.address.city.value).toBe('');
    expectTypeOf(result.current.field.address).not.toHaveProperty('town');

    await act(() => result.current.requestSubmit());

    expect(result.current.field.name.error).toBe('This value is already taken.');
  });
});
