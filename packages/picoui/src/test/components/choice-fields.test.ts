import { describe, expect, it, vi } from 'vitest';

import type { FieldOption } from '../../main/index.js';
import { AutocompleteFieldElement, ComboFieldElement, SelectFieldElement } from '../../main/index.js';

customElements.define('plain-select-field', class extends SelectFieldElement {});
customElements.define('plain-combo-field', class extends ComboFieldElement {});
customElements.define('plain-autocomplete-field', class extends AutocompleteFieldElement {});

const LANGUAGES: readonly FieldOption[] = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English', description: 'The default' },
  { value: 'fr', label: 'French', disabled: true },
  { value: 'it', label: 'Italian' },
];

function mount<E extends HTMLElement>(html: string): E {
  document.body.innerHTML = html;

  return document.body.firstElementChild as E;
}

const shadow = (field: HTMLElement) => field.shadowRoot!;

const inputOf = (field: HTMLElement) => shadow(field).querySelector<HTMLInputElement>('[part="input"]')!;

const errorOf = (field: HTMLElement) => shadow(field).querySelector<HTMLElement>('[part="error"]')!;

const clearOf = (field: HTMLElement) => shadow(field).querySelector<HTMLButtonElement>('.frame > .icon-button')!;

const chipsOf = (field: HTMLElement) =>
  [...shadow(field).querySelectorAll('[part="chip"]')].map((chip) => chip.querySelector('.chip-label')!.textContent);

function press(input: HTMLInputElement, key: string): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
}

describe('SelectFieldElement', () => {
  it('shows the label of its value, also when the options come after it', () => {
    const field = mount<SelectFieldElement>('<plain-select-field label="Language"></plain-select-field>');

    field.value = 'en';
    expect(field.selectedOptions).toEqual([{ value: 'en', label: 'en' }]);

    field.options = LANGUAGES;
    expect(field.selectedOptions[0]!.label).toBe('English');
    expect(inputOf(field).value).toBe('English');
    expect(inputOf(field).readOnly).toBe(true);
    expect(field.values).toEqual(['en']);
  });

  it('picks with the keyboard, and fires `input` and `change`', () => {
    const field = mount<SelectFieldElement>('<plain-select-field></plain-select-field>');
    const changes = vi.fn();
    const inputs = vi.fn();

    field.options = LANGUAGES;
    field.addEventListener('change', changes);
    field.addEventListener('input', inputs);
    inputOf(field).focus();
    press(inputOf(field), 'ArrowDown');
    press(inputOf(field), 'ArrowDown');
    press(inputOf(field), 'Enter');

    expect(field.value).toBe('en');
    expect(changes).toHaveBeenCalledOnce();
    expect(inputs).toHaveBeenCalledOnce();
  });

  it('shows the values of `multiple` as chips, which remove them', () => {
    const field = mount<SelectFieldElement>('<plain-select-field multiple></plain-select-field>');
    const changes = vi.fn();

    field.options = LANGUAGES;
    field.values = ['de', 'it'];
    field.addEventListener('change', changes);

    expect(chipsOf(field)).toEqual(['German', 'Italian']);

    shadow(field).querySelector<HTMLButtonElement>('[part="chip"] button')!.click();

    expect(field.values).toEqual(['it']);
    expect(chipsOf(field)).toEqual(['Italian']);
    expect(changes).toHaveBeenCalledOnce();
  });

  it('has a clear button only with a value, and never when required', () => {
    const field = mount<SelectFieldElement>('<plain-select-field></plain-select-field>');
    const changes = vi.fn();

    field.options = LANGUAGES;
    field.addEventListener('change', changes);
    expect(clearOf(field).hidden).toBe(true);

    field.value = 'de';
    expect(clearOf(field).hidden).toBe(false);
    expect(clearOf(field).getAttribute('aria-label')).toBe('Clear');

    clearOf(field).click();
    expect(field.values).toEqual([]);
    expect(inputOf(field).value).toBe('');
    expect(changes).toHaveBeenCalledOnce();

    field.value = 'de';
    field.required = true;
    expect(clearOf(field).hidden).toBe(true);
  });

  it('is invalid while required and empty, and shows its message on a submit', () => {
    const field = mount<SelectFieldElement>('<plain-select-field required></plain-select-field>');

    field.options = LANGUAGES;
    expect(field.validationMessage).toBe('Please fill in this field.');
    expect(errorOf(field).hidden).toBe(true);

    field.dispatchEvent(new Event('invalid', { cancelable: true }));
    expect(errorOf(field).hidden).toBe(false);

    field.value = 'de';
    expect(field.validationMessage).toBe('');
    expect(errorOf(field).hidden).toBe(true);
  });

  it('goes back to the values the app set last on a form\'s reset', () => {
    const field = mount<SelectFieldElement>('<plain-select-field></plain-select-field>');

    field.options = LANGUAGES;
    field.value = 'de';
    inputOf(field).focus();
    press(inputOf(field), 'ArrowDown');
    press(inputOf(field), 'ArrowDown');
    press(inputOf(field), 'Enter');
    expect(field.value).toBe('en');

    field.formResetCallback();
    expect(field.value).toBe('de');
    expect(inputOf(field).value).toBe('German');
  });

  it('keeps the typed text\'s events inside', () => {
    const field = mount<ComboFieldElement>('<plain-combo-field></plain-combo-field>');
    const inputs = vi.fn();

    field.options = LANGUAGES;
    field.addEventListener('input', inputs);
    type(inputOf(field), 'ger');

    expect(inputs).not.toHaveBeenCalled();
  });
});

describe('ComboFieldElement', () => {
  it('narrows its list by the typed text, and picks', () => {
    const field = mount<ComboFieldElement>('<plain-combo-field></plain-combo-field>');

    field.options = LANGUAGES;
    inputOf(field).focus();
    type(inputOf(field), 'ital');
    press(inputOf(field), 'Enter');

    expect(inputOf(field).readOnly).toBe(false);
    expect(field.value).toBe('it');
    expect(inputOf(field).value).toBe('Italian');
  });
});

describe('AutocompleteFieldElement', () => {
  it('loads its options while typing, and keeps the label of a pick', async () => {
    vi.useFakeTimers();

    const field = mount<AutocompleteFieldElement>('<plain-autocomplete-field></plain-autocomplete-field>');
    const load = vi.fn((query: string) =>
      Promise.resolve(LANGUAGES.filter((each) => each.label.toLowerCase().includes(query.toLowerCase())))
    );

    field.load = load;
    inputOf(field).focus();
    type(inputOf(field), 'eng');
    await vi.advanceTimersByTimeAsync(300);

    expect(load).toHaveBeenCalledWith('eng', expect.any(AbortSignal));

    press(inputOf(field), 'Enter');
    expect(field.selectedOptions).toEqual([LANGUAGES[1]]);
    vi.useRealTimers();
  });

  it('takes its values with their labels', () => {
    const field = mount<AutocompleteFieldElement>('<plain-autocomplete-field multiple></plain-autocomplete-field>');

    field.selectedOptions = [{ value: 'u1', label: 'Jane Doe' }, { value: 'u2', label: 'John Roe' }];

    expect(field.values).toEqual(['u1', 'u2']);
    expect(chipsOf(field)).toEqual(['Jane Doe', 'John Roe']);
  });

  it('has a minimum query length of 1, and throws on a negative one', () => {
    const field = mount<AutocompleteFieldElement>('<plain-autocomplete-field></plain-autocomplete-field>');

    expect(field.minQueryLength).toBe(1);
    expect(() => {
      field.minQueryLength = -1;
    }).toThrow(RangeError);
  });
});

describe('maxChips', () => {
  const moreOf = (field: HTMLElement) => shadow(field).querySelector<HTMLElement>('.chip-more');

  const valuesTextOf = (field: HTMLElement) => shadow(field).querySelector<HTMLElement>('[part="values"]');

  it('shows every value as a chip by default, at most maxChips and +N with it, the values as text with 0', () => {
    const field = mount<SelectFieldElement>('<plain-select-field multiple></plain-select-field>');

    field.options = LANGUAGES;
    field.values = ['de', 'en', 'it'];
    expect(field.maxChips).toBe(Infinity);
    expect(chipsOf(field)).toEqual(['German', 'English', 'Italian']);
    expect(moreOf(field)).toBeNull();

    field.maxChips = 1;
    expect(field.getAttribute('max-chips')).toBe('1');
    expect(chipsOf(field)).toEqual(['German']);
    expect(moreOf(field)!.textContent).toBe('+22 more');
    expect(moreOf(field)!.querySelector('[aria-hidden]')!.textContent).toBe('+2');

    field.maxChips = 0;
    expect(chipsOf(field)).toEqual([]);
    expect(moreOf(field)).toBeNull();
    expect(valuesTextOf(field)!.textContent).toBe('German, English, Italian');

    field.maxChips = Infinity;
    expect(field.hasAttribute('max-chips')).toBe(false);
    expect(chipsOf(field)).toHaveLength(3);
  });

  it('throws on a negative number; an invalid attribute is the default', () => {
    const field = mount<SelectFieldElement>('<plain-select-field multiple max-chips="x"></plain-select-field>');

    expect(field.maxChips).toBe(Infinity);
    expect(() => {
      field.maxChips = -1;
    }).toThrow(RangeError);
  });
});

describe('the select field\'s variant', () => {
  it('is default, and reflects subtle as its attribute', () => {
    const field = document.createElement('plain-select-field') as SelectFieldElement;

    expect(field.variant).toBe('default');

    field.variant = 'subtle';

    expect(field.getAttribute('variant')).toBe('subtle');
  });

  it('takes an invalid attribute as default, and throws for an invalid property', () => {
    const field = document.createElement('plain-select-field') as SelectFieldElement;

    field.setAttribute('variant', 'loud');

    expect(field.variant).toBe('default');
    expect(() => {
      field.variant = 'loud' as never;
    }).toThrow(RangeError);
  });

  it('keeps the input\'s text in its sizer: the value\'s label, else the placeholder', () => {
    const field = document.createElement('plain-select-field') as SelectFieldElement;

    field.variant = 'subtle';
    field.placeholder = 'Pick one';
    field.options = [{ value: '25', label: '25 per page' }, { value: '50', label: '50 per page' }];
    document.body.append(field);

    const sizer = field.shadowRoot!.querySelector('.sizer')!;

    expect(sizer.textContent).toBe('Pick one');

    field.value = '50';
    // Reading the shadow root runs the batched render.
    void field.shadowRoot;

    expect(sizer.textContent).toBe('50 per page');
    expect(sizer.getAttribute('aria-hidden')).toBe('true');
    field.remove();
  });
});
