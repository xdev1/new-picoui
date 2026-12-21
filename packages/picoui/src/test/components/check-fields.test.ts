import { describe, expect, it, vi } from 'vitest';

import type { FieldOption } from '../../main/index.js';
import { CheckboxElement, CheckboxGroupElement, RadioGroupElement } from '../../main/index.js';

customElements.define('plain-checkbox', class extends CheckboxElement {});
customElements.define('plain-checkbox-group', class extends CheckboxGroupElement {});
customElements.define('plain-radio-group', class extends RadioGroupElement {});

const fruitOptions: readonly FieldOption[] = [
  { value: 'a', label: 'Apple', description: 'Red or green' },
  { value: 'b', label: 'Banana' },
  { value: 'c', label: 'Cherry', disabled: true },
];

function mount<E extends HTMLElement>(html: string): E {
  document.body.innerHTML = html;

  return document.body.firstElementChild as E;
}

const inputsOf = (field: HTMLElement) => [...field.shadowRoot!.querySelectorAll<HTMLInputElement>('input')];

const errorOf = (field: HTMLElement) => field.shadowRoot!.querySelector<HTMLElement>('[part="error"]')!;

describe('CheckboxElement', () => {
  it('starts with the attribute, and the property and the user change it', () => {
    const box = mount<CheckboxElement>('<plain-checkbox label="Accept" checked></plain-checkbox>');
    const changes = vi.fn();

    expect(box.checked).toBe(true);
    expect(box.value).toBe('on');

    box.addEventListener('change', changes);
    inputsOf(box)[0]!.click();
    expect(box.checked).toBe(false);
    expect(changes).toHaveBeenCalledOnce();

    box.formResetCallback();
    expect(box.checked).toBe(true);
  });

  it('is indeterminate by the property only, until the user\'s next change', () => {
    const box = mount<CheckboxElement>('<plain-checkbox label="All"></plain-checkbox>');
    // Through the shadow root each time: reading it runs a pending render.
    const input = () => inputsOf(box)[0]!;

    box.indeterminate = true;

    expect(input().indeterminate).toBe(true);
    expect(input().getAttribute('aria-checked') ?? 'mixed').toBe('mixed');
    expect(box.checked).toBe(false);

    input().click();

    expect(box.indeterminate).toBe(false);
    expect(input().indeterminate).toBe(false);
    expect(box.checked).toBe(true);
  });

  it('exposes its label text as the part `text`', () => {
    const box = mount<CheckboxElement>('<plain-checkbox label="Accept"></plain-checkbox>');

    expect(box.shadowRoot!.querySelector('[part="text"]')?.textContent).toContain('Accept');
  });

  it('must be checked when required, with its own message', () => {
    const box = mount<CheckboxElement>('<plain-checkbox label="Accept" required></plain-checkbox>');

    expect(box.validationMessage).toBe('Please check this box.');

    box.dispatchEvent(new Event('invalid', { cancelable: true }));
    expect(errorOf(box).hidden).toBe(false);

    box.checked = true;
    expect(box.validationMessage).toBe('');
    expect(errorOf(box).hidden).toBe(true);
  });
});

describe('CheckboxGroupElement', () => {
  it('has a checkbox per option, and the checked ones as its values', () => {
    const group = mount<CheckboxGroupElement>('<plain-checkbox-group label="Fruit"></plain-checkbox-group>');
    const changes = vi.fn();

    group.options = fruitOptions;
    group.values = ['b'];
    group.addEventListener('change', changes);

    const inputs = inputsOf(group);

    expect(inputs.map((input) => input.type)).toEqual(['checkbox', 'checkbox', 'checkbox']);
    expect(inputs.map((input) => input.checked)).toEqual([false, true, false]);
    expect(inputs[2]!.disabled).toBe(true);

    inputs[0]!.click();
    expect(group.values).toEqual(['a', 'b']);
    expect(group.selectedOptions.map((option) => option.label)).toEqual(['Apple', 'Banana']);
    expect(changes).toHaveBeenCalledOnce();

    group.formResetCallback();
    expect(group.values).toEqual(['b']);
  });

  it('needs one option when required', () => {
    const group = mount<CheckboxGroupElement>('<plain-checkbox-group required></plain-checkbox-group>');

    group.options = fruitOptions;
    expect(group.validationMessage).toBe('Please choose an option.');

    group.values = ['a'];
    expect(group.validationMessage).toBe('');
  });
});

describe('RadioGroupElement', () => {
  it('has a radio button per option, one chosen', () => {
    const group = mount<RadioGroupElement>('<plain-radio-group label="Fruit"></plain-radio-group>');
    const changes = vi.fn();

    group.options = fruitOptions;
    group.value = 'a';
    group.addEventListener('change', changes);

    const inputs = inputsOf(group);

    expect(inputs.map((input) => input.type)).toEqual(['radio', 'radio', 'radio']);
    expect(group.shadowRoot!.querySelector('[role="radiogroup"]')).not.toBeNull();

    inputs[1]!.click();
    expect(group.value).toBe('b');
    expect(inputs.map((input) => input.checked)).toEqual([false, true, false]);
    expect(changes).toHaveBeenCalledOnce();

    group.value = '';
    expect(inputsOf(group).every((input) => !input.checked)).toBe(true);
  });

  it('keeps its inputs when the same options are set again, and takes other ones', () => {
    const group = mount<RadioGroupElement>('<plain-radio-group label="Fruit"></plain-radio-group>');

    group.options = fruitOptions;

    const first = inputsOf(group)[0];

    group.options = fruitOptions.map((option) => ({ ...option }));

    expect(inputsOf(group)[0]).toBe(first);

    group.options = [{ value: 'd', label: 'Date' }];

    expect(inputsOf(group).map((input) => input.value)).toEqual(['d']);
  });

  it('lays out its options vertically by default, or horizontally', () => {
    const group = mount<RadioGroupElement>('<plain-radio-group orientation="diagonal"></plain-radio-group>');
    // Through the shadow root: reading it runs a pending render.
    const list = () => group.shadowRoot!.querySelector<HTMLElement>('[part="options"]')!;

    expect(group.orientation).toBe('vertical');

    group.orientation = 'horizontal';
    expect(list().dataset['orientation']).toBe('horizontal');
    expect(() => {
      group.orientation = 'diagonal' as 'vertical';
    }).toThrow(RangeError);
  });
});

describe('the radio group segmented', () => {
  it('is radios by default; segmented marks its options, its radios still the browser group', () => {
    const group = mount<RadioGroupElement>('<plain-radio-group appearance="nonsense"></plain-radio-group>');
    // Through the shadow root: reading it runs a pending render.
    const options = () => group.shadowRoot!.querySelector<HTMLElement>('[part="options"]')!;

    group.options = fruitOptions;
    expect(group.appearance).toBe('radios');
    expect(options().dataset['appearance']).toBe('default');

    group.appearance = 'segmented';
    expect(group.getAttribute('appearance')).toBe('segmented');
    expect(options().dataset['appearance']).toBe('segmented');

    inputsOf(group)[1]!.click();
    expect(group.value).toBe('b');
    expect(() => {
      group.appearance = 'tabs' as 'radios';
    }).toThrow(RangeError);
  });

  it('has no appearance in the checkbox group', () => {
    const group = mount<CheckboxGroupElement>('<plain-checkbox-group appearance="segmented"></plain-checkbox-group>');

    expect(group.shadowRoot!.querySelector<HTMLElement>('[part="options"]')!.dataset['appearance']).toBe('default');
  });
});
