import { act, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { z } from 'zod';

import type { I18nAdapter, NumberFieldElement, TextFieldElement } from '../../main/index.js';
import type { FieldBinding, FormSubmitResult, FormValidation } from '../../main/react/index.js';
import { AppRoot, NumberField, TextField, useFormValidation } from '../../main/react/index.js';

const schema = z.object({
  name: z.string().min(2, 'At least 2 characters.').max(20),
  age: z.number().min(18, 'You must be 18.').nullable(),
  address: z.object({ city: z.string() }),
  tags: z.array(z.string()),
});

type Values = z.output<typeof schema>;

const german: I18nAdapter = {
  currentLocale: () => 'de-DE',
  translate: (_namespace, key) => (key === 'valueMissing' ? 'Bitte ausfüllen.' : null),
};

const tick = () => act(() => new Promise((resolve) => setTimeout(resolve)));

function mount(onSubmit: (values: Values) => void | FormSubmitResult = vi.fn(), initial = {}) {
  let form: FormValidation | undefined;

  function SignUp(): ReactElement {
    const [own, field] = useFormValidation(schema, { initial, onSubmit });

    form = own;

    return (
      <form {...own.props}>
        <TextField bind={field.name} label="Name" />
        <NumberField bind={field.age} label="Age" />
        <TextField bind={field.address.city} label="City" />
        <p className="form-error">{own.formError}</p>
      </form>
    );
  }

  const { container } = render(<AppRoot i18n={german}>{<SignUp />}</AppRoot>);
  const [name, age, city] = container.querySelectorAll<HTMLElement>('form > *');

  return {
    form: () => form!,
    formElement: container.querySelector('form')!,
    name: name as TextFieldElement,
    age: age as NumberFieldElement,
    city: city as TextFieldElement,
  };
}

function type(field: TextFieldElement, text: string): void {
  const input = field.shadowRoot!.querySelector('input')!;

  act(() => {
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  });
}

function leave(field: HTMLElement): void {
  act(() => {
    field.shadowRoot!.querySelector('input')!.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, composed: true }),
    );
  });
}

describe('useFormValidation', () => {
  it('gives the fields their values, names (their paths) and the schema\'s rules', async () => {
    const { name, age, city, formElement } = mount(vi.fn(), { name: 'Jane' });

    await tick();

    expect(formElement.noValidate).toBe(true);
    expect(name.value).toBe('Jane');
    expect(name.name).toBe('name');
    expect(name.required).toBe(true);
    expect(name.minLength).toBe(2);
    expect(name.maxLength).toBe(20);
    expect(age.value).toBe(null);
    expect(age.required).toBe(false);
    expect(age.min).toBe(18);
    expect(city.name).toBe('address.city');
    expect(city.required).toBe(true);
    expect(name.error).toBe('');
  });

  it('shows a message once the user left a field they changed, and follows the value', async () => {
    const { name } = mount();

    type(name, 'J');
    await tick();
    expect(name.error).toBe('');

    leave(name);
    expect(name.error).toBe('At least 2 characters.');

    type(name, 'Jane');
    await tick();
    expect(name.error).toBe('');
  });

  it('says that an empty required field is missing in the provider\'s language', async () => {
    const { name } = mount();

    type(name, 'J');
    type(name, '');
    leave(name);
    await tick();

    expect(name.error).toBe('Bitte ausfüllen.');
  });

  it('shows every message on a submit, and calls onSubmit only with valid values', async () => {
    const onSubmit = vi.fn();
    const { formElement, name, age, city } = mount(onSubmit);

    await act(async () => {
      formElement.requestSubmit();
    });
    await tick();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(name.error).toBe('Bitte ausfüllen.');
    expect(age.error).toBe('');
    expect(city.error).toBe('Bitte ausfüllen.');

    type(name, 'Jane');
    type(city, 'Graz');
    await tick();

    await act(async () => {
      formElement.requestSubmit();
    });
    await tick();

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Jane', age: null, address: { city: 'Graz' }, tags: [] });
  });

  it('shows the server\'s messages', async () => {
    const { form, name, formElement } = mount(
      () => ({ fieldErrors: { name: 'Taken.' }, formError: 'Not saved.' }),
      { name: 'Jane', address: { city: 'Graz' } },
    );

    expect(await act(() => form().requestSubmit())).toEqual({ ok: false, error: 'Not saved.' });
    expect(name.error).toBe('Taken.');
    expect(form().formError).toBe('Not saved.');
    expect(formElement.querySelector('.form-error')!.textContent).toBe('Not saved.');
  });

  it('knows its changes and resets', async () => {
    const { form, name } = mount();

    expect(form().isDirty()).toBe(false);

    type(name, 'J');
    leave(name);
    expect(form().isDirty()).toBe(true);

    act(() => form().reset());
    await tick();

    expect(form().isDirty()).toBe(false);
    expect(name.value).toBe('');
    expect(name.error).toBe('');
  });

  it('gives the same functions on every render', async () => {
    const { form, name } = mount();
    const { props, requestSubmit, isDirty } = form();

    type(name, 'Jane');
    await tick();

    expect(form().props).toBe(props);
    expect(form().requestSubmit).toBe(requestSubmit);
    expect(form().isDirty).toBe(isDirty);
  });

  it('types the bindings by the schema', () => {
    type Fields = ReturnType<typeof useFormValidation<typeof schema>>[1];

    expectTypeOf<Fields['name']>().toEqualTypeOf<FieldBinding<string>>();
    expectTypeOf<Fields['age']>().toEqualTypeOf<FieldBinding<number | null>>();
    expectTypeOf<Fields['address']['city']>().toEqualTypeOf<FieldBinding<string>>();
    expectTypeOf<Fields['tags']>().toEqualTypeOf<FieldBinding<readonly string[]>>();
  });
});
