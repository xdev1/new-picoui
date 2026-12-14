import type { DatePicker } from '../../main/components/date-field/date-picker/index.js';
import { createDatePicker } from '../../main/components/date-field/date-picker/index.js';
import { createDemoI18n } from './i18n.js';

export { DemoDateField };

const CALENDAR_ICON = `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
  <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z"/>
</svg>`;

// The gap between the field and its popup.
const POPUP_OFFSET = 4;

let counter = 0;

// A date field of the demo: a read-only text box with the date in the locale, and a button that opens the date
// picker in a popover; a click on a day takes it and closes the popover (a click on the chosen day clears it). Its
// `value` is 'YYYY-MM-DD' or '', like a `type="date"` input's; `label` (an attribute) names its input; `change` (bubbling) when the user changes it. Light DOM,
// exported and not registered.
class DemoDateField extends HTMLElement {
  readonly #i18n = createDemoI18n();
  #value = '';
  #input: HTMLInputElement | undefined;
  #popup: HTMLElement | undefined;
  #picker: DatePicker | undefined;
  #unsubscribe: (() => void) | undefined;

  get value(): string {
    return this.#value;
  }

  set value(value: string) {
    this.#value = value;
    this.#update();
  }

  connectedCallback(): void {
    if (this.#input === undefined) {
      this.#render();
    }

    this.#unsubscribe = this.#i18n.onChange?.(() => this.#update());
  }

  disconnectedCallback(): void {
    this.#unsubscribe?.();
    this.#unsubscribe = undefined;
  }

  #render(): void {
    const id = `date-picker-demo-date-field-${++counter}`;

    this.className = 'date-picker-demo-date-field';

    this.innerHTML = `
      <input class="date-picker-demo-date-field__input" readonly aria-label="${this.getAttribute('label') ?? ''}">
      <button class="date-picker-demo-date-field__button" type="button" popovertarget="${id}" aria-label="Choose a date">
        ${CALENDAR_ICON}
      </button>
      <div class="date-picker-demo-date-field__popup" id="${id}" popover>
        <div class="date-picker-demo-date-field__picker" data-picker></div>
      </div>`;

    this.#input = this.querySelector('input')!;
    this.#popup = this.querySelector('[popover]')!;
    this.#picker = createDatePicker({
      i18n: this.#i18n,
      onChange: (value) => {
        this.#value = value;
        this.#update();
        this.#popup?.hidePopover();
        this.dispatchEvent(new Event('change', { bubbles: true }));
      },
    });

    this.#picker.render(this.querySelector<HTMLElement>('[data-picker]')!);

    this.#input.addEventListener('click', () => this.#popup?.showPopover());

    // Below the field, at its start; above it where there is no room below. A value only known at run time: inline.
    this.#popup.addEventListener('beforetoggle', (event) => {
      if ((event as ToggleEvent).newState !== 'open') {
        return;
      }

      const field = this.getBoundingClientRect();
      const popup = this.#popup!;

      popup.style.left = `${field.left}px`;
      popup.style.top = `${field.bottom + POPUP_OFFSET}px`;

      requestAnimationFrame(() => {
        if (field.bottom + POPUP_OFFSET + popup.offsetHeight > innerHeight) {
          popup.style.top = `${Math.max(0, field.top - POPUP_OFFSET - popup.offsetHeight)}px`;
        }
      });
    });

    this.#update();
  }

  #update(): void {
    if (this.#input === undefined || this.#picker === undefined) {
      return;
    }

    const date = parseDay(this.#value);

    this.#input.value = date === null
      ? ''
      : date.toLocaleString(this.#i18n.currentLocale(), { dateStyle: 'medium' });

    if (this.#picker.value !== this.#value) {
      this.#picker.value = this.#value;
    }
  }
}

function parseDay(value: string): Temporal.PlainDate | null {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? Temporal.PlainDate.from(value) : null;
}
