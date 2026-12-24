import { html } from 'lit';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type {
  AppRootElement,
  CheckboxElement,
  CheckboxGroupElement,
  I18nAdapter,
  NumberFieldElement,
  SelectFieldElement,
  TextFieldElement,
} from '../../main/index.js';
import type { FieldBinding, FormSubmitResult } from '../../main/lit/index.js';
import { bind, FormController } from '../../main/lit/index.js';
import type { TestElement } from './helpers.js';
import { mount } from './helpers.js';

const schema = z.object({
  name: z.string().min(2, 'At least 2 characters.').max(20),
  age: z.number().min(18, 'You must be 18.').nullable(),
  address: z.object({ city: z.string() }),
  tags: z.array(z.string()),
  color: z.string().optional(),
  agreed: z.literal(true, 'Please agree.'),
});

type Values = z.output<typeof schema>;

const valid = { name: 'Jane', address: { city: 'Paris' }, tags: ['a'], color: 'red', agreed: true } as const;
const options = ['a', 'b'].map((value) => ({ value, label: value.toUpperCase() }));
const colors = [{ value: 'red', label: 'Red' }, { value: 'blue', label: 'Blue' }];

const german: I18nAdapter = {
  currentLocale: () => 'de-DE',
  translate: (_namespace, key) => (key === 'valueMissing' ? 'Bitte ausfüllen.' : null),
};

const tick = () => new Promise((resolve) => setTimeout(resolve));

type Submit = (values: Values) => void | FormSubmitResult | Promise<void | FormSubmitResult>;

async function mountForm(onSubmit: Submit = vi.fn<Submit>(), initial: object = {}, parent?: Element) {
  let form: FormController<typeof schema> | undefined;

  const host = await mount((own) => {
    const controller = new FormController(own, schema, { initial, onSubmit });

    form = controller;

    const { field } = controller;

    return () =>
      html`
      <form ${controller.props}>
        <ui-text-field id="name" label="Name" ${field.name}></ui-text-field>
        <ui-number-field id="age" ${field.age}></ui-number-field>
        <ui-text-field id="city" ${field.address.city}></ui-text-field>
        <ui-checkbox-group id="tags" ${field.tags} .options=${options}></ui-checkbox-group>
        <ui-select-field id="color" ${field.color} .options=${colors}></ui-select-field>
        <ui-checkbox id="agreed" ${field.agreed}></ui-checkbox>
        <p>${controller.formError}${controller.submitting ? 'Saving' : ''}</p>
      </form>
    `;
  }, parent);

  await tick();

  return { host, form: form!, name: host.find<TextFieldElement>('#name') };
}

function type(field: HTMLElement, text: string): void {
  const input = field.shadowRoot!.querySelector('input')!;

  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
}

const leave = (field: HTMLElement) =>
  field.shadowRoot!.querySelector('input')!.dispatchEvent(
    new FocusEvent('focusout', { bubbles: true, composed: true }),
  );

const submit = (host: TestElement) => host.find('form').dispatchEvent(new Event('submit', { cancelable: true }));

describe('FormController', () => {
  it('gives the bound elements their values, names (their paths) and the schema\'s rules', async () => {
    const { host, name } = await mountForm(undefined, valid);
    const age = host.find<NumberFieldElement>('#age');

    expect(host.find<HTMLFormElement>('form').noValidate).toBe(true);
    expect([name.value, name.name, name.required, name.minLength, name.maxLength]).toEqual([
      'Jane',
      'name',
      true,
      2,
      20,
    ]);
    expect(name.label).toBe('Name');
    expect([age.value, age.required, age.min]).toEqual([null, false, 18]);
    expect(host.find<TextFieldElement>('#city').name).toBe('address.city');
    expect(host.find<TextFieldElement>('#city').value).toBe('Paris');
    expect(host.find<CheckboxGroupElement>('#tags').values).toEqual(['a']);
    expect(host.find<CheckboxElement>('#agreed').checked).toBe(true);
    expect(host.find<CheckboxElement>('#agreed').value).toBe('on');
  });

  it('gives a select its value also before its options, with their label', async () => {
    const { host } = await mountForm(undefined, valid);
    const select = host.find<SelectFieldElement>('#color');

    expect(select.value).toBe('red');
    expect(select.selectedOptions.map((option) => option.label)).toEqual(['Red']);
    expect(select.shadowRoot!.querySelector('input')!.value).toBe('Red');
  });

  it('shows a message after the user left a field they changed, then follows the value', async () => {
    const { form, name } = await mountForm();

    leave(name);
    type(name, 'J');
    await tick();
    expect(name.error).toBe('');
    expect(form.isDirty()).toBe(true);

    leave(name);
    expect(name.error).toBe('At least 2 characters.');

    type(name, 'Jane');
    await tick();
    expect(name.error).toBe('');
  });

  it('submits the checked values, `submitting` meanwhile', async () => {
    let done = (): void => {};
    const onSubmit = vi.fn<Submit>(() => new Promise<void>((resolve) => (done = resolve)));
    const { host, form } = await mountForm(onSubmit, valid);
    const event = new Event('submit', { cancelable: true });

    expect(form.valid).toBe(true);
    host.find('form').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    await tick();

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ ...valid, age: null });
    expect(host.find('p').textContent).toBe('Saving');

    done();
    await tick();
    expect(host.find('p').textContent).toBe('');
  });

  it('shows every message on a submit that is not valid, and focuses the first field with one', async () => {
    const onSubmit = vi.fn<Submit>();
    const { host, name } = await mountForm(onSubmit, { name: 'Jane' });

    // jsdom has no `delegatesFocus`; the focus itself: `overlays.browser.test.ts`.
    const [cityFocus, agreedFocus] = ['#city', '#agreed'].map((id) => vi.spyOn(host.find(id), 'focus'));

    submit(host);
    await tick();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(name.error).toBe('');
    expect(host.find<TextFieldElement>('#city').error).not.toBe('');
    expect(host.find<CheckboxElement>('#agreed').error).toBe('Please agree.');
    expect(cityFocus).toHaveBeenCalledOnce();
    expect(agreedFocus).not.toHaveBeenCalled();
  });

  it('shows the server\'s messages, until the field changes', async () => {
    const { host, form, name } = await mountForm(
      () => ({ fieldErrors: { name: 'Taken.' }, formError: 'Not saved.' }),
      valid,
    );

    expect(await form.requestSubmit()).toEqual({ ok: false, error: 'Not saved.' });
    await host.updateComplete;
    expect(name.error).toBe('Taken.');
    expect(host.find('p').textContent).toBe('Not saved.');

    type(name, 'John');
    expect(name.error).toBe('');
  });

  it('puts the start values back', async () => {
    const { host, form, name } = await mountForm(undefined, valid);

    type(name, 'John');
    host.find<CheckboxGroupElement>('#tags').shadowRoot!.querySelectorAll('input')[1]!.click();
    expect(host.find<CheckboxGroupElement>('#tags').values).toEqual(['a', 'b']);
    expect(form.field.tags.value).toEqual(['a', 'b']);

    form.reset();
    expect(name.value).toBe('Jane');
    expect(host.find<CheckboxGroupElement>('#tags').values).toEqual(['a']);
    expect(form.isDirty()).toBe(false);
  });

  it('says that a field is empty in the language of the fields\' provider', async () => {
    const root = document.createElement('ui-app-root') as AppRootElement;

    root.i18n = german;
    document.body.append(root);

    const { form, name } = await mountForm(undefined, {}, root);

    await form.requestSubmit();
    expect(name.error).toBe('Bitte ausfüllen.');
  });

  it('gives the same props and fields each time, which tell where they belong', async () => {
    const { form } = await mountForm();
    const { render } = await import('lit');
    const place = document.createElement('div');

    expect(form.props).toBe(form.props);
    expect(form.field.name).toBe(form.field.name);
    expect(() => render(html`${form.field.name}`, place)).toThrow(/belongs on an element/);
    expect(() => render(html`${form.props}`, document.createElement('div'))).toThrow(/belong on its element/);
  });

  it('leaves nothing of a field on an element that switches to another one', async () => {
    let first = true;

    const host = await mount((own) => {
      const { field } = new FormController(own, schema, { initial: valid });

      return () => html`<ui-text-field maxlength="9" ${first ? field.name : field.address.city}></ui-text-field>`;
    });

    const element = host.find<TextFieldElement>('ui-text-field');
    const state = () => [element.name, element.value, element.minLength, element.maxLength];

    await tick();
    expect(state()).toEqual(['name', 'Jane', 2, 20]);

    first = false;
    host.requestUpdate();
    await tick();
    expect(state()).toEqual(['address.city', 'Paris', 0, 9]);

    first = true;
    host.requestUpdate();
    await tick();
    expect(state()).toEqual(['name', 'Jane', 2, 20]);
  });

  it('follows its fields again when their host comes back', async () => {
    const { host, form, name } = await mountForm(undefined, valid);

    host.remove();
    form.field.name.onChange('John');
    expect(name.value).toBe('Jane');

    document.body.append(host);
    await tick();
    expect(name.value).toBe('John');
  });

  it('types the fields and the values by the schema', () => {
    const host = { requestUpdate: () => {} };
    const { field } = new FormController(host, schema, { onSubmit: ({ name }) => void name.length });

    const name: FieldBinding<string> = field.name;
    const age: FieldBinding<number | null> = field.age;

    expect([name.value, age.value]).toEqual(['', null]);
    // @ts-expect-error: no field of the schema
    expect(field.other).toBeUndefined();
    // @ts-expect-error: no Standard Schema
    expect(() => new FormController(host, {})).toThrow();
  });
});

describe('bind', () => {
  it('takes a binding of any form engine, called once per change', async () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    const state = { value: 'a', error: '' };

    const host = await mount(() => () =>
      html`<ui-text-field ${
        bind({ ...state, name: 'x', label: 'X', required: true, onChange, onBlur })
      }></ui-text-field>`
    );

    const field = host.find<TextFieldElement>('ui-text-field');

    expect([field.value, field.name, field.label, field.required]).toEqual(['a', 'x', 'X', true]);

    type(field, 'b');
    field.shadowRoot!.querySelector('input')!.dispatchEvent(new Event('change', { bubbles: true }));
    leave(field);
    expect(onChange).toHaveBeenCalledExactlyOnceWith('b');
    expect(onBlur).toHaveBeenCalledOnce();

    // The app did not take it: its next render shows its own value.
    state.error = 'No.';
    host.requestUpdate();
    await host.updateComplete;
    expect([field.value, field.error]).toEqual(['a', 'No.']);
  });

  it('waits for an element that is defined later', async () => {
    const binding = { value: 'a', error: 'No.', onChange: () => {} };
    const host = await mount(() => () => html`<app-late-field ${bind(binding)}></app-late-field>`);
    const { TextFieldElement: Base } = await import('../../main/index.js');

    customElements.define('app-late-field', class extends Base {});
    await tick();

    const field = host.find<TextFieldElement>('app-late-field');

    expect([field.value, field.error]).toEqual(['a', 'No.']);
  });

  it('belongs on an element', async () => {
    const { render } = await import('lit');

    expect(() => render(html`${bind({ value: '', onChange: () => {} })}`, document.createElement('div')))
      .toThrow(/belongs on an element/);
  });
});
