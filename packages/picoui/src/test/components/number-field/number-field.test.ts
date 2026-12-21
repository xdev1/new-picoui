import { describe, expect, it, vi } from 'vitest';

import type { I18nAdapter } from '../../../main/index.js';
import { AppRootElement, NumberFieldElement } from '../../../main/index.js';

const german: I18nAdapter = { currentLocale: () => 'de-DE', translate: () => null };

customElements.define('plain-number-field', class extends NumberFieldElement {});
customElements.define(
  'german-provider',
  class extends AppRootElement {
    constructor() {
      super();
      this.i18n = german;
    }
  },
);

function mount(html: string): NumberFieldElement {
  document.body.innerHTML = html;

  const first = document.body.firstElementChild;

  return (first instanceof AppRootElement ? first.firstElementChild : first) as NumberFieldElement;
}

const inputOf = (field: NumberFieldElement) => field.shadowRoot!.querySelector('input')!;

function type(field: NumberFieldElement, text: string): void {
  const input = inputOf(field);

  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
}

describe('NumberFieldElement', () => {
  it('selects its shown text, in the locale, also before a render', () => {
    const field = mount('<german-provider><plain-number-field value="1234.5"></plain-number-field></german-provider>');

    field.value = 98765.25;
    field.select();

    expect(inputOf(field).value).toBe('98.765,25');
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 9]);

    field.setSelectionRange(0, 6);
    expect([field.selectionStart, field.selectionEnd, field.selectionDirection]).toEqual([0, 6, 'none']);
  });

  it('shows its value in the adapter\'s locale, and starts with the attribute', () => {
    const field = mount('<german-provider><plain-number-field value="1234.5"></plain-number-field></german-provider>');

    expect(field.value).toBe(1234.5);
    expect(inputOf(field).value).toBe('1.234,5');
  });

  it('reads the typed text, and shows it in the locale\'s form when committed', () => {
    const field = mount('<german-provider><plain-number-field></plain-number-field></german-provider>');
    const changes = vi.fn();

    field.addEventListener('change', changes);
    type(field, '1234,5');
    expect(field.value).toBe(1234.5);
    expect(inputOf(field).value).toBe('1234,5');

    inputOf(field).dispatchEvent(new Event('change'));
    expect(inputOf(field).value).toBe('1.234,5');
    expect(changes).toHaveBeenCalledOnce();
  });

  it('keeps a text that may still become a number but is none, as bad input', () => {
    const field = mount('<plain-number-field></plain-number-field>');

    // A group of one digit: may still become `1,500`.
    type(field, '1,5');
    inputOf(field).dispatchEvent(new Event('change'));

    expect(field.value).toBeNull();
    expect(inputOf(field).value).toBe('1,5');
    expect(field.validationMessage).toBe('Please enter a number.');
  });

  it('checks the limits', () => {
    const field = mount('<plain-number-field min="1" max="1000"></plain-number-field>');

    field.value = 0;
    expect(field.validationMessage).toBe('The value must be at least 1.');

    field.value = 5000;
    expect(field.validationMessage).toBe('The value must be at most 1,000.');

    field.value = null;
    expect(field.validationMessage).toBe('');

    field.required = true;
    expect(field.validationMessage).toBe('Please fill in this field.');
    expect(() => {
      field.step = 0;
    }).toThrow(RangeError);
  });

  it('steps by the arrow keys within the limits', () => {
    const field = mount('<plain-number-field step="0.1" max="0.3"></plain-number-field>');
    const changes = vi.fn();
    const up = () => inputOf(field).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));

    field.addEventListener('change', changes);
    up();
    up();
    up();
    up();

    // At the limit, nothing.
    expect(field.value).toBe(0.3);
    expect(changes).toHaveBeenCalledTimes(3);
  });

  it('shows the step buttons only with a step, off at their limits', () => {
    const field = mount('<plain-number-field min="0" max="1"></plain-number-field>');
    // Through the shadow root each time: reading it runs a pending render.
    const steps = () => field.shadowRoot!.querySelector<HTMLElement>('.steps')!;
    const down = () => steps().querySelectorAll('button')[0]!;
    const up = () => steps().querySelectorAll('button')[1]!;

    expect(field.step).toBeNull();
    expect(steps().hidden).toBe(true);

    field.step = 0.5;
    field.value = 1;

    expect(steps().hidden).toBe(false);
    expect(down().getAttribute('aria-label')).toBe('Decrease');
    expect(up().disabled).toBe(true);

    down().dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    down().dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));

    expect(field.value).toBe(0.5);
    expect(up().disabled).toBe(false);

    // A screen reader's click (no pointer).
    down().dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true }));

    expect(field.value).toBe(0);
    expect(down().disabled).toBe(true);

    field.readOnly = true;
    expect(up().disabled).toBe(true);

    field.step = null;
    expect(field.hasAttribute('step')).toBe(false);
    expect(steps().hidden).toBe(true);
  });

  it('repeats a step while its button is held', () => {
    vi.useFakeTimers();

    try {
      const field = mount('<plain-number-field step="1"></plain-number-field>');
      const up = field.shadowRoot!.querySelectorAll('.step-button')[1]!;

      up.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
      vi.advanceTimersByTime(400 + 60 * 2);
      up.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      vi.advanceTimersByTime(1000);

      expect(field.value).toBe(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('lets only what may become a number be typed or pasted', () => {
    const field = mount('<plain-number-field min="0"></plain-number-field>');
    const input = inputOf(field);

    const inserts = (data: string, inputType = 'insertText') => {
      const event = new InputEvent('beforeinput', { inputType, data, cancelable: true });

      input.setSelectionRange(input.value.length, input.value.length);
      input.dispatchEvent(event);

      return !event.defaultPrevented;
    };

    type(field, '1,234');

    expect(inserts('5')).toBe(true);
    expect(inserts('.')).toBe(true);
    expect(inserts('a')).toBe(false);
    expect(inserts('-')).toBe(false);
    expect(inserts('12 €', 'insertFromPaste')).toBe(false);

    type(field, '1.5');

    expect(inserts('.')).toBe(false);
    // A group after the decimal separator.
    expect(inserts(',')).toBe(false);

    // A text that got in anyway (a drop) is put back.
    type(field, '1.5x');

    expect(input.value).toBe('1.5');
    expect(field.value).toBe(1.5);
  });

  it('lets a minus be typed at the start where min is below 0, in the locale\'s form', () => {
    const field = mount('<german-provider><plain-number-field></plain-number-field></german-provider>');
    const input = inputOf(field);

    const inserts = (data: string, at: number) => {
      const event = new InputEvent('beforeinput', { inputType: 'insertText', data, cancelable: true });

      input.setSelectionRange(at, at);
      input.dispatchEvent(event);

      return !event.defaultPrevented;
    };

    type(field, '1.234,5');

    expect(inserts('-', 0)).toBe(true);
    expect(inserts('-', 2)).toBe(false);
    expect(inserts(',', 7)).toBe(false);
    expect(inserts('5', 7)).toBe(true);
  });

  it('goes back to the attribute on a form\'s reset', () => {
    const field = mount('<plain-number-field value="7"></plain-number-field>');

    type(field, '9');
    field.formResetCallback();

    expect(field.value).toBe(7);
  });
});
