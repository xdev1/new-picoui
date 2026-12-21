import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';

import type {
  AppRootElement,
  AutocompleteFieldElement,
  ButtonElement,
  CheckboxElement,
  CheckboxGroupElement,
  FieldOption,
  NumberFieldElement,
  SelectFieldElement,
  TextareaFieldElement,
  TextFieldElement,
} from '../../main/index.js';
import { createUiTheme } from '../../main/themes/index.js';
import {
  AppRoot,
  AutocompleteField,
  Button,
  Checkbox,
  CheckboxGroup,
  NumberField,
  Option,
  SelectField,
  TextareaField,
  TextField,
} from '../../main/vue/index.js';
import { mount, unmount } from './helpers.js';

const languageOptions: readonly FieldOption[] = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
];

afterEach(() => {
  vi.restoreAllMocks();
});

function change(field: HTMLElement, property: string, value: unknown, event: string): void {
  Reflect.set(field, property, value);
  field.dispatchEvent(new Event(event));
}

describe('the Vue fields', () => {
  it('set the props by their names in markup, and their defaults again', async () => {
    const warn = vi.spyOn(console, 'warn');
    const full = ref(true);
    const field = mount<TextFieldElement>(() =>
      h(
        TextField,
        full.value
          ? { id: 'x', class: 'wide', label: 'Name', readonly: true, maxlength: 5, placeholder: 'Ada' }
          : { label: 'Name' },
      )
    );

    expect(field.localName).toMatch(/^internal-text-field-\d+$/);
    expect([field.id, field.className]).toEqual(['x', 'wide']);
    expect([field.label, field.readOnly, field.maxLength, field.placeholder]).toEqual(['Name', true, 5, 'Ada']);

    full.value = false;
    await nextTick();
    expect([field.label, field.readOnly, field.maxLength, field.placeholder]).toEqual(['Name', false, Infinity, '']);
    expect(warn).not.toHaveBeenCalled();
  });

  it('take a boolean written without a value (`required`), and names in kebab-case', () => {
    // As Vue's compiler gives them.
    const props = { required: '', 'max-rows': 4 } as object;
    const field = mount<TextareaFieldElement>(() => h(TextareaField, props));

    expect([field.required, field.maxRows]).toEqual([true, 4]);
  });

  it('bind a text both ways, and keep the user\'s without a model', async () => {
    const name = ref('Ada');
    const field = mount<TextFieldElement>(() =>
      h(TextField, { modelValue: name.value, 'onUpdate:modelValue': (value) => (name.value = value) })
    );

    expect(field.value).toBe('Ada');
    change(field, 'value', 'Grace', 'input');
    expect(name.value).toBe('Grace');

    name.value = 'Alan';
    await nextTick();
    expect(field.value).toBe('Alan');

    unmount();

    const label = ref('A');
    const free = mount<TextFieldElement>(() => h(TextField, { label: label.value }));

    free.value = 'typed';
    label.value = 'B';
    await nextTick();
    expect([free.label, free.value]).toEqual(['B', 'typed']);
  });

  it('bind a number, `null` for none', async () => {
    const age = ref<number | null>(5);
    const field = mount<NumberFieldElement>(() =>
      h(NumberField, { modelValue: age.value, 'onUpdate:modelValue': (value) => (age.value = value) })
    );

    change(field, 'value', 7, 'input');
    expect(age.value).toBe(7);

    age.value = null;
    await nextTick();
    expect(field.value).toBeNull();

    change(field, 'value', 3, 'input');
    change(field, 'value', null, 'input');
    expect(age.value).toBeNull();
  });

  it('bind a checkbox and a group', () => {
    const onCheck = vi.fn();
    const onValues = vi.fn();
    const box = mount<CheckboxElement>(() => h(Checkbox, { modelValue: true, 'onUpdate:modelValue': onCheck }));

    expect([box.checked, box.value]).toEqual([true, 'on']);
    change(box, 'checked', false, 'change');
    expect(onCheck).toHaveBeenCalledWith(false);
    unmount();

    const group = mount<CheckboxGroupElement>(() =>
      h(CheckboxGroup, { options: languageOptions, modelValue: ['en'], 'onUpdate:modelValue': onValues })
    );

    expect(group.values).toEqual(['en']);
    change(group, 'values', ['de', 'en'], 'change');
    expect(onValues).toHaveBeenCalledWith(['de', 'en']);
  });

  it('bind one choice as a text, several as a list', async () => {
    const language = ref('en');
    const field = mount<SelectFieldElement>(() =>
      h(SelectField, {
        options: languageOptions,
        modelValue: language.value,
        'onUpdate:modelValue': (value: string) => (language.value = value),
      })
    );

    expect(field.selectedOptions).toEqual([languageOptions[1]]);
    change(field, 'values', ['de'], 'change');
    expect(language.value).toBe('de');
    change(field, 'values', [], 'change');
    expect(language.value).toBe('');
    unmount();

    const languages = ref(['en']);
    const several = mount<SelectFieldElement>(() =>
      h(SelectField, {
        multiple: true,
        options: languageOptions,
        modelValue: languages.value,
        'onUpdate:modelValue': (value: string[]) => (languages.value = value),
      })
    );

    change(several, 'values', ['en', 'de'], 'change');
    expect(languages.value).toEqual(['en', 'de']);

    // A change in place.
    languages.value.pop();
    await nextTick();
    expect(several.values).toEqual(['en']);
  });

  it('have the type of the model that fits `multiple`', () => {
    // Only checked by `tsc`.
    const trees = [
      () => h(SelectField, { options: languageOptions, modelValue: 'de' }),
      () => h(SelectField, { options: languageOptions, multiple: true, modelValue: ['de'] }),
      // @ts-expect-error: several values need `multiple`.
      () => h(SelectField, { options: languageOptions, modelValue: ['de'] }),
      // @ts-expect-error: a number field's value is no text.
      () => h(NumberField, { modelValue: '5' }),
    ];

    expect(trees).toHaveLength(4);
  });

  it('take a select\'s options as components too, with a model that finds their labels', async () => {
    const german = ref('German');
    const field = mount<SelectFieldElement>(() =>
      h(SelectField, { label: 'Language', modelValue: 'en' }, () => [
        h(Option, { value: 'de', description: 'Deutsch' }, () => german.value),
        h(Option, { value: 'en' }, () => 'English'),
        h(Option, { disabled: true }, () => 'French'),
      ])
    );

    expect(field.firstElementChild!.localName).toMatch(/^internal-option-\d+$/);
    expect(field.options.map(({ value, label, disabled }) => [value, label, disabled === true])).toEqual([
      ['de', 'German', false],
      ['en', 'English', false],
      ['French', 'French', true],
    ]);
    expect(field.options[0]!.description).toBe('Deutsch');
    expect(field.selectedOptions).toEqual([{ value: 'en', label: 'English' }]);

    german.value = 'Deutsch';
    await nextTick();
    await Promise.resolve();
    expect(field.options[0]!.label).toBe('Deutsch');
  });

  it('follow options changed in place, and give them no new ones when something else changes', async () => {
    const options = ref<FieldOption[]>([{ value: 'de', label: 'German' }]);
    const label = ref('A');
    const field = mount<SelectFieldElement>(() => h(SelectField, { options: options.value, label: label.value }));

    options.value.push({ value: 'en', label: 'English' });
    options.value[0]!.label = 'Deutsch';
    await nextTick();
    expect(field.options.map((option) => option.label)).toEqual(['Deutsch', 'English']);

    const before = field.options;

    label.value = 'B';
    await nextTick();
    expect(field.label).toBe('B');
    expect(field.options).toBe(before);
  });

  it('give the autocomplete its loader and the labels of its values', () => {
    const load = () => Promise.resolve(languageOptions);
    const field = mount<AutocompleteFieldElement>(() =>
      h(AutocompleteField, { load, modelValue: 'u1', selectedOptions: [{ value: 'u1', label: 'Jane Doe' }] })
    );

    expect(field.load).toBe(load);
    expect(field.selectedOptions[0]!.label).toBe('Jane Doe');
  });

  it('report the blur once, and have the slot `start`', () => {
    const onBlur = vi.fn();
    const field = mount<TextFieldElement>(() => h(TextField, { onBlur }, { start: () => [h('b', 'EUR')] }));

    expect(field.querySelector('[slot="start"]')!.textContent).toBe('EUR');
    field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(onBlur).toHaveBeenCalledOnce();
  });
});

describe('the Vue button and app root', () => {
  it('pass the content and the click', async () => {
    const onClick = vi.fn();
    const count = ref(1);
    const button = mount<ButtonElement>(() =>
      h(Button, { variant: 'primary', type: 'button', onClick }, { default: () => `Save ${count.value}` })
    );

    expect([button.variant, button.type, button.textContent]).toEqual(['primary', 'button', 'Save 1']);
    button.click();
    expect(onClick).toHaveBeenCalledOnce();

    count.value = 2;
    await nextTick();
    expect(button.textContent).toBe('Save 2');
  });

  it('provide the theme and the adapter, changed in place', async () => {
    const theme = createUiTheme();
    const i18n = ref({ currentLocale: () => 'de-DE', translate: () => null });
    const given = ref<typeof theme | undefined>(theme);
    const root = mount<AppRootElement>(() =>
      h(AppRoot, { theme: given.value, i18n: i18n.value }, { default: () => [h(TextField, { label: 'Name' })] })
    );

    expect(root.theme).toEqual(theme);
    expect(root.i18n!.currentLocale()).toBe('de-DE');
    expect((root.firstElementChild as TextFieldElement).label).toBe('Name');

    given.value = undefined;
    await nextTick();
    expect(root.theme).toBeNull();
  });
});
