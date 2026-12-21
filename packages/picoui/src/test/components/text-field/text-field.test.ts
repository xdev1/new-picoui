import { describe, expect, it, vi } from 'vitest';

import type { I18nAdapter } from '../../../main/index.js';
import { AppRootElement, TextFieldElement } from '../../../main/index.js';

customElements.define('plain-text-field', class extends TextFieldElement {});

let language = 'en-US';
const languageListeners = new Set<() => void>();

const german: Record<string, string> = {
  valueMissing: 'Bitte füllen Sie dieses Feld aus.',
};

const adapter: I18nAdapter = {
  currentLocale: () => language,
  translate: (namespace, key, _params, locale) => namespace === 'ui' && locale === 'de-DE' ? german[key] ?? null : null,
  onChange: (listener) => {
    languageListeners.add(listener);

    return () => languageListeners.delete(listener);
  },
};

// A provider with a German adapter that follows a language switch.
customElements.define(
  'translating-provider',
  class extends AppRootElement {
    constructor() {
      super();
      this.i18n = adapter;
    }
  },
);

function mount(html: string): TextFieldElement {
  document.body.innerHTML = html;

  const first = document.body.firstElementChild;

  return (first instanceof AppRootElement ? first.firstElementChild : first) as TextFieldElement;
}

const part = (field: TextFieldElement, name: string) =>
  field.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

const input = (field: TextFieldElement) => part(field, 'input') as HTMLInputElement;

function type(field: TextFieldElement, value: string): void {
  input(field).value = value;
  input(field).dispatchEvent(new Event('input', { bubbles: true, composed: true }));
}

const blur = (field: TextFieldElement) => input(field).dispatchEvent(new FocusEvent('blur'));

describe('TextFieldElement', () => {
  it('renders the label, the required mark, the description and the placeholder from its attributes', () => {
    const field = mount(
      '<plain-text-field label="Name" description="As in the passport" placeholder="Jane Doe" required></plain-text-field>',
    );

    expect(part(field, 'label').textContent).toBe('Name*');
    expect(part(field, 'label').hidden).toBe(false);
    expect(part(field, 'description').textContent).toBe('As in the passport');
    expect(input(field).placeholder).toBe('Jane Doe');
    expect(input(field).getAttribute('aria-required')).toBe('true');
    expect(input(field).getAttribute('aria-describedby')).toBe('description');
  });

  it('hides an empty label and description', () => {
    const field = mount('<plain-text-field></plain-text-field>');

    expect(part(field, 'label').hidden).toBe(true);
    expect(part(field, 'description').hidden).toBe(true);
    expect(input(field).hasAttribute('aria-describedby')).toBe(false);
  });

  it('takes its value from the attribute until it is set or typed', () => {
    const field = mount('<plain-text-field value="a"></plain-text-field>');

    expect(field.value).toBe('a');
    expect(input(field).value).toBe('a');

    field.setAttribute('value', 'b');
    expect(field.value).toBe('b');

    type(field, 'typed');
    field.setAttribute('value', 'c');
    expect(field.value).toBe('typed');
    expect(field.defaultValue).toBe('c');
  });

  it('resets to its default value, and forgets its message', () => {
    const field = mount('<plain-text-field value="start" required></plain-text-field>');

    type(field, '');
    blur(field);
    expect(part(field, 'error').hidden).toBe(false);

    field.formResetCallback();
    expect(field.value).toBe('start');
    expect(part(field, 'error').hidden).toBe(true);

    field.setAttribute('value', 'new default');
    expect(field.value).toBe('new default');
  });

  it('fires `change` out of its shadow root', () => {
    const field = mount('<plain-text-field></plain-text-field>');
    const listener = vi.fn();

    field.addEventListener('change', listener);
    input(field).dispatchEvent(new Event('change'));

    expect(listener).toHaveBeenCalledOnce();
  });

  it('shows nothing while untouched, marks an invalid change at once, and shows its message on blur', () => {
    const field = mount('<plain-text-field required></plain-text-field>');

    expect(field.validationMessage).toBe('Please fill in this field.');
    expect(input(field).hasAttribute('aria-invalid')).toBe(false);

    blur(field);
    expect(part(field, 'error').hidden).toBe(true);

    type(field, 'x');
    type(field, '');
    expect(input(field).getAttribute('aria-invalid')).toBe('true');
    expect(part(field, 'error').hidden).toBe(true);

    blur(field);
    expect(part(field, 'error').hidden).toBe(false);
    expect(part(field, 'error').textContent).toBe('Please fill in this field.');
    expect(input(field).getAttribute('aria-describedby')).toBe('error');

    type(field, 'ok');
    expect(part(field, 'error').hidden).toBe(true);
    expect(input(field).hasAttribute('aria-invalid')).toBe(false);
  });

  it('shows its message on `invalid` (a submit), not on `checkValidity()`', () => {
    const field = mount('<plain-text-field required></plain-text-field>');
    const event = new Event('invalid', { cancelable: true });

    field.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(part(field, 'error').hidden).toBe(false);
  });

  it('checks the length of a value that is not empty', () => {
    const field = mount('<plain-text-field minlength="3" maxlength="5"></plain-text-field>');

    expect(field.validationMessage).toBe('');

    type(field, 'ab');
    expect(field.validationMessage).toBe('Please enter at least 3 characters.');

    field.value = 'abcdefg';
    expect(field.validationMessage).toBe('Please enter at most 5 characters.');
    expect(input(field).maxLength).toBe(5);
  });

  it('puts an error of the app first, and validates neither disabled nor read-only', () => {
    const field = mount('<plain-text-field required></plain-text-field>');

    field.setCustomValidity('Taken already.');
    expect(field.validationMessage).toBe('Taken already.');

    field.setCustomValidity('');
    field.readOnly = true;
    expect(field.validationMessage).toBe('');

    field.readOnly = false;
    field.disabled = true;
    expect(field.validationMessage).toBe('');
    expect(input(field).disabled).toBe(true);

    field.disabled = false;
    field.formDisabledCallback(true);
    expect(input(field).disabled).toBe(true);
  });

  it('has the DOM defaults for its limits, and throws on a negative one', () => {
    const field = mount('<plain-text-field minlength="x"></plain-text-field>');

    expect(field.minLength).toBe(0);
    expect(field.maxLength).toBe(Infinity);

    field.maxLength = 10;
    expect(field.getAttribute('maxlength')).toBe('10');

    field.maxLength = Infinity;
    expect(field.hasAttribute('maxlength')).toBe(false);
    expect(() => {
      field.minLength = -1;
    }).toThrow(RangeError);
  });

  it('takes its texts from the adapter, and renders them again when the language changes', () => {
    const field = mount('<translating-provider><plain-text-field required></plain-text-field></translating-provider>');

    field.dispatchEvent(new Event('invalid', { cancelable: true }));
    expect(part(field, 'error').textContent).toBe('Please fill in this field.');

    language = 'de-DE';
    for (const listener of languageListeners) {
      listener();
    }

    expect(part(field, 'error').textContent).toBe('Bitte füllen Sie dieses Feld aus.');

    field.remove();
    expect(languageListeners.size).toBe(0);
    language = 'en-US';
  });

  it('has autocomplete off by default, also for an empty attribute', () => {
    document.body.innerHTML = '<plain-text-field autocomplete=""></plain-text-field>';

    const field = document.querySelector<TextFieldElement>('plain-text-field')!;
    // Through the shadow root each time: reading it runs a pending render.
    const input = () => field.shadowRoot!.querySelector('input')!;

    expect(field.autocomplete).toBe('off');
    expect(input().getAttribute('autocomplete')).toBe('off');

    field.autocomplete = 'name';
    expect(input().getAttribute('autocomplete')).toBe('name');

    field.removeAttribute('autocomplete');
    expect(input().getAttribute('autocomplete')).toBe('off');
  });

  it('selects a part of its text', () => {
    const field = mount('<plain-text-field value="report.pdf"></plain-text-field>');

    field.setSelectionRange(0, 6);

    expect([input(field).selectionStart, input(field).selectionEnd]).toEqual([0, 6]);
  });

  it('has the selection members of an input, also before a render', () => {
    const field = mount('<plain-text-field value="report.pdf"></plain-text-field>');

    field.value = 'minutes.pdf';
    field.selectionStart = 2;
    field.selectionEnd = 7;
    field.selectionDirection = 'backward';

    expect([input(field).selectionStart, input(field).selectionEnd]).toEqual([2, 7]);
    expect([field.selectionStart, field.selectionEnd, field.selectionDirection]).toEqual([2, 7, 'backward']);

    field.select();

    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 11]);
  });
});

describe('clearable and the slot start', () => {
  const clearOf = (field: TextFieldElement) => field.shadowRoot!.querySelector<HTMLButtonElement>('.clear-button')!;

  it('has a clear button while it has a value, which empties it like the user', () => {
    const field = mount('<plain-text-field clearable></plain-text-field>');
    const inputs = vi.fn();
    const changes = vi.fn();

    field.addEventListener('input', inputs);
    field.addEventListener('change', changes);
    expect(field.clearable).toBe(true);
    expect(clearOf(field).hidden).toBe(true);

    field.value = 'Smith';
    expect(clearOf(field).hidden).toBe(false);
    expect(clearOf(field).getAttribute('aria-label')).toBe('Clear');
    expect(clearOf(field).tabIndex).toBe(-1);

    clearOf(field).click();
    expect(field.value).toBe('');
    expect(field.shadowRoot!.querySelector('input')!.value).toBe('');
    expect(inputs).toHaveBeenCalledOnce();
    expect(changes).toHaveBeenCalledOnce();
    expect(clearOf(field).hidden).toBe(true);
  });

  it('has none without clearable, nor while required, disabled or read-only', () => {
    const field = mount('<plain-text-field value="Smith"></plain-text-field>');

    expect(clearOf(field).hidden).toBe(true);

    field.clearable = true;
    expect(clearOf(field).hidden).toBe(false);

    for (const attribute of ['required', 'disabled', 'readonly']) {
      field.toggleAttribute(attribute, true);
      expect(clearOf(field).hidden).toBe(true);
      field.toggleAttribute(attribute, false);
    }
  });

  it('shows the slot start before the input, inside its frame', () => {
    const field = mount('<plain-text-field><button slot="start">Contains</button></plain-text-field>');
    const frame = field.shadowRoot!.querySelector('[part="frame"]')!;
    const slot = frame.querySelector<HTMLSlotElement>('slot[name="start"]')!;

    expect(slot.nextElementSibling).toBe(field.shadowRoot!.querySelector('input'));
    expect(slot.assignedElements().map((each) => each.textContent)).toEqual(['Contains']);
  });
});
