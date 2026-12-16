import { createHost, faceComponent } from '../shared/component.js';
import type { FieldValidity } from '../shared/field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from '../shared/field-parts.js';
import { fieldProps, placeholderProp } from '../shared/field-props.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels, syncLabels } from '../shared/form-layout-channel.js';
import { createLocalizer, FALLBACK_LOCALE } from '../shared/texts.js';
import { constant } from '../shared/utils.js';
import type { DatePicker, DatePickerSelectionMode } from './date-picker/index.js';
import { createDatePicker } from './date-picker/index.js';
import { formatDateValue } from './format-date-value.js';
import { dateFieldStyles, pickerThemeOf } from './styles.js';

export { DateFieldElement };

const SELECTION_MODES = constant(
  [
    'date',
    'dates',
    'dateRange',
    'dateTime',
    'dateTimeRange',
    'time',
    'timeRange',
    'week',
    'weeks',
    'weekRange',
    'month',
    'months',
    'monthRange',
    'quarter',
    'quarters',
    'quarterRange',
    'year',
    'years',
    'yearRange',
  ] as const satisfies readonly DatePickerSelectionMode[],
);

// The modes of several values and of times: the popover stays open for more (a click outside or Escape closes it).
const OPEN_MODES = constant(
  ['dates', 'weeks', 'months', 'quarters', 'years', 'time', 'timeRange', 'dateTime', 'dateTimeRange'] as const,
);

const CALENDAR_ICON =
  '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z"/></svg>';

// Bootstrap Icons' "clock": the icon of the time mode (its popup has no calendar).
const CLOCK_ICON =
  '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z"/><path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0"/></svg>';

// The clock with a dotted stretch of its dial (a span of time): the icon of the time range mode.
const TIME_RANGE_ICON =
  '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8.515 1.019A7 7 0 0 0 8 1V0a8 8 0 0 1 .589.022zm2.004.45a7 7 0 0 0-.985-.299l.219-.976q.576.129 1.126.342zm1.37.71a7 7 0 0 0-.439-.27l.493-.87a8 8 0 0 1 .979.654l-.615.789a7 7 0 0 0-.418-.302zm1.834 1.79a7 7 0 0 0-.653-.796l.724-.69q.406.429.747.91zm.744 1.352a7 7 0 0 0-.214-.468l.893-.45a8 8 0 0 1 .45 1.088l-.95.313a7 7 0 0 0-.179-.483m.53 2.507a7 7 0 0 0-.1-1.025l.985-.17q.1.58.116 1.17zm-.131 1.538q.05-.254.081-.51l.993.123a8 8 0 0 1-.23 1.155l-.964-.267q.069-.247.12-.501m-.952 2.379q.276-.436.486-.908l.914.405q-.24.54-.555 1.038zm-.964 1.205q.183-.183.35-.378l.758.653a8 8 0 0 1-.401.432z"/><path d="M8 1a7 7 0 1 0 4.95 11.95l.707.707A8.001 8.001 0 1 1 8 0z"/><path d="M7.5 3a.5.5 0 0 1 .5.5v5.21l3.248 1.856a.5.5 0 0 1-.496.868l-3.5-2A.5.5 0 0 1 7 9V3.5a.5.5 0 0 1 .5-.5"/></svg>';

const CLEAR_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>';

// The date picker's least width of a sheet (its `SHEET_WIDTH_EM`, internal there).
const SHEET_WIDTH_EM = 17.5;

// Each field's rule of its value (what does not fit the mode is left out): its picker's, in the field's mode.
const valueRules = new WeakMap<HTMLElement, (value: string) => string>();

// Each field's anchor name (the popover is placed at its button); unique on the page.
let anchorCount = 0;

/**
 * A date field: a button with the value in the locale ("Dec 4, 2026", "Week 49, 2026", "Dec 1 – 14, 2026"), which
 * opens the date picker (`@local/picoui/date-picker`) in a popover. Every mode of the picker (`selectionMode`: dates,
 * weeks, months, quarters, years, times; one, several or a range); its value is the picker's text (`2026-12-04`,
 * `2026-W49`, `2026-12-01,2026-12-14`), also in the form.
 *
 * A single mode closes the popover on the pick, a range with its end; several values and times keep it open (a click
 * outside or Escape closes it). A field that is not `required` has a button that clears it.
 *
 * ```ts
 * customElements.define('app-date-field', DateFieldElement);
 * ```
 */
class DateFieldElement extends faceComponent({
  description:
    'A date field: a button with the value in the locale, which opens the date picker in a popover; every mode of the picker. Form-associated.',
  props: {
    ...fieldProps,
    required: {
      ...fieldProps.required,
      description: 'Whether a value is needed; a required field has no clear button.',
    },
    value: {
      type: String,
      default: '',
      normalize: (value, element) => valueRules.get(element)?.(value) ?? value,
      attr: {},
      description:
        'The picker\'s text: `2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`, `14:30`, `2026-12-04T14:30`; several comma-separated, a range its two ends; `\'\'` for none. What does not fit the mode is left out. A form\'s reset goes back to the value the app set last.',
    },
    placeholder: {
      ...placeholderProp,
      description: 'Shown while there is no value.',
    },
    selectionMode: {
      type: String,
      default: 'date' as DatePickerSelectionMode,
      check: (value) => (SELECTION_MODES as readonly string[]).includes(value),
      attr: { reflected: true },
      description: 'What is picked: a date, several, a range; of days, weeks, months, quarters, years or times.',
    },
    minDate: {
      type: String,
      default: '',
      check: (value) => value === '' || isDay(value),
      attr: { reflected: true },
      description: 'The first selectable day (`2026-01-01`); `\'\'` for none.',
    },
    maxDate: {
      type: String,
      default: '',
      check: (value) => value === '' || isDay(value),
      attr: { reflected: true },
      description: 'The last selectable day (`2026-12-31`); `\'\'` for none.',
    },
    maxSheetCount: {
      type: Number,
      default: 1,
      check: (value) => isSheetCount(value),
      attr: { reflected: true },
      description: 'The most calendar sheets side by side (consecutive months, years, …), from 1 to 3, as many as fit.',
    },
  },
  styles: dateFieldStyles,
  parts: {
    'label': 'The label.',
    'required-mark': 'The mark of a required field, in the label.',
    'description': 'The note below the label.',
    'frame': 'The frame around the button, the clear button and the icon.',
    'input': 'The button that shows the value and opens the picker.',
    'popup': 'The popover with the picker.',
    'footer': 'A range\'s footer in the popover: what is picked so far, and Clear.',
    'error': 'The message of its first error.',
  },
  events: {
    input: {
      type: Event,
      description: 'The user picked or cleared a value.',
    },
    change: {
      type: Event,
      description: 'The user picked or cleared a value.',
    },
  },
}) {
  readonly #host = createHost(this, undefined, () => this.#validity());

  readonly #parts = new FieldParts(() => this.#host.theme.errorPlacement);

  readonly #userInvalid = new UserInvalid(() => this.#host.internals.form?.noValidate === true);

  readonly #frame: HTMLDivElement;

  readonly #button: HTMLButtonElement;

  readonly #text: HTMLSpanElement;

  readonly #clear: HTMLButtonElement;

  readonly #icon: HTMLSpanElement;

  readonly #popup: HTMLDivElement;

  readonly #calendar: HTMLDivElement;

  // A range's footer: what is picked so far, and a Clear button.
  readonly #footer: HTMLDivElement;

  readonly #picked: HTMLSpanElement;

  readonly #clearRange: HTMLButtonElement;

  #picker: DatePicker;

  // The provider's theme and adapter the picker was made with, and the settings it was given last.
  #pickerConfig: readonly unknown[];

  #pickerSettings: readonly unknown[];

  // The value the app set last (a form's reset goes back to it), and the user's last one.
  #appValue = '';

  #userValue: string | undefined;

  #customMessage = '';

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor() {
    super();

    const anchor = `--date-field-${++anchorCount}`;

    this.#frame = element('div', 'frame');
    this.#frame.setAttribute('part', 'frame');
    this.#frame.style.setProperty('anchor-name', anchor);

    this.#button = element('button', 'input');
    this.#button.type = 'button';
    this.#button.id = 'control';
    this.#button.setAttribute('part', 'input');
    this.#button.setAttribute('aria-haspopup', 'dialog');
    this.#button.setAttribute('aria-expanded', 'false');
    this.#button.setAttribute('aria-labelledby', 'label-text value');
    this.#text = element('span', '');
    this.#text.id = 'value';
    this.#button.append(this.#text);

    this.#clear = element('button', 'icon-button');
    this.#clear.type = 'button';
    this.#clear.tabIndex = -1;
    this.#clear.innerHTML = CLEAR_ICON;

    this.#icon = element('span', 'calendar-icon');
    this.#frame.append(this.#button, this.#clear, this.#icon);

    this.#popup = element('div', 'popup');
    this.#popup.setAttribute('part', 'popup');
    this.#popup.setAttribute('role', 'dialog');
    this.#popup.setAttribute('aria-labelledby', 'label-text');
    this.#popup.popover = 'auto';
    this.#popup.style.setProperty('position-anchor', anchor);

    this.#calendar = element('div', 'calendar');
    this.#footer = element('div', 'footer');
    this.#footer.setAttribute('part', 'footer');
    this.#picked = element('span', 'picked');
    this.#picked.setAttribute('aria-live', 'polite');
    this.#clearRange = element('button', 'footer-button');
    this.#clearRange.type = 'button';
    this.#footer.append(this.#picked, this.#clearRange);
    this.#popup.append(this.#calendar, this.#footer);
    this.#parts.label.querySelector('span')!.id = 'label-text';
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#parts.label, this.#parts.description, this.#frame, this.#parts.error, this.#popup);

    this.#pickerConfig = this.#configOfPicker();
    this.#pickerSettings = this.#settingsOfPicker();
    this.#picker = this.#createPicker(this.value);
    this.#picker.render(this.#calendar);
    this.#syncValue();

    valueRules.set(this, (value) => {
      this.#syncPicker();

      if (this.#picker.value !== value) {
        this.#picker.value = value;
      }

      return this.#picker.value;
    });

    this.#button.addEventListener('click', () => this.#toggle());
    this.#button.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' && !this.#isOpen()) {
        event.preventDefault();
        this.#open();
      }
    });

    this.#button.addEventListener('blur', () => {
      if (!this.#isOpen() && this.#userInvalid.blur()) {
        this.#host.requestUpdate();
      }
    });

    // A press keeps the focus where it is.
    this.#clear.addEventListener('pointerdown', (event) => event.preventDefault());
    this.#clear.addEventListener('click', () => this.#userChange(''));

    this.#clearRange.addEventListener('click', () => {
      this.#userChange('');
      this.#close();
    });

    // Closed (a pick, Escape, a click outside): the focus back on the button, and the message may show.
    this.#popup.addEventListener('toggle', (event) => {
      const open = (event as ToggleEvent).newState === 'open';

      this.#button.setAttribute('aria-expanded', String(open));

      if (!open) {
        if (this.shadowRoot!.activeElement === null || this.#popup.contains(this.shadowRoot!.activeElement)) {
          this.#button.focus();
        }

        if (this.#userInvalid.blur()) {
          this.#host.requestUpdate();
        }
      }
    });

    // The field shows its message itself, so not the browser's bubble; the first invalid field takes the focus.
    this.addEventListener('invalid', (event) => {
      if (this.#quiet) {
        return;
      }

      event.preventDefault();
      this.#userInvalid.report();
      this.#host.requestUpdate();
      takeFocus(this.#button);
    });

    this.#host.addController({
      hostConnected: () => showLabels(this.#host.internals, labelsOfParent(this)),
      hostDisconnected: () => showLabels(this.#host.internals, NO_LAYOUT),
      hostUpdate: () => this.#render(),
    });
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#customMessage = String(message);
    this.#host.requestUpdate();
  }

  /** Whether the field is valid; fires `invalid` if not, but shows nothing. */
  override checkValidity(): boolean {
    this.#quiet = true;

    try {
      return super.checkValidity();
    } finally {
      this.#quiet = false;
    }
  }

  /** A form's reset: the value the app set last, the message forgotten. */
  override formResetCallback(): void {
    this.#noteAppValue();
    super.formResetCallback();
    this.value = this.#appValue;
    this.#userInvalid.reset();
    this.#host.requestUpdate();
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    showLabels(this.#host.internals, placement);
  }

  #configOfPicker(): readonly unknown[] {
    return [this.#host.theme, this.#host.i18n];
  }

  #settingsOfPicker(): readonly unknown[] {
    return [this.selectionMode, this.minDate, this.maxDate, this.maxSheetCount];
  }

  // The picker with the field's properties.
  #createPicker(value: string): DatePicker {
    const picker = createDatePicker({
      highlightCurrent: true,
      selectionMode: this.selectionMode,
      minDate: plainDate(this.minDate),
      maxDate: plainDate(this.maxDate),
      maxSheetCount: this.maxSheetCount,
      value,
      theme: pickerThemeOf(this.#host.theme),
      i18n: this.#host.i18n,
      onChange: (value) => this.#userChange(value),
    });

    return picker;
  }

  // The picker as the provider and the properties say: made anew for another theme or adapter (it takes them only
  // when made), else given the changed settings. Also before a value is read in the mode.
  #syncPicker(): void {
    const config = this.#configOfPicker();
    const settings = this.#settingsOfPicker();

    if (!same(config, this.#pickerConfig)) {
      this.#pickerConfig = config;
      this.#pickerSettings = settings;
      this.#picker.destroy();
      this.#picker = this.#createPicker(this.value);
      this.#picker.render(this.#calendar);
    } else if (!same(settings, this.#pickerSettings)) {
      this.#pickerSettings = settings;
      this.#picker.update({
        selectionMode: this.selectionMode,
        minDate: plainDate(this.minDate),
        maxDate: plainDate(this.maxDate),
        maxSheetCount: this.maxSheetCount,
      });
    }
  }

  // The value as the picker reads it in its mode (another mode leaves out what does not fit it).
  #syncValue(): void {
    if (this.#picker.value !== this.value) {
      this.#picker.value = this.value;
    }

    if (this.#picker.value !== this.value) {
      this.value = this.#picker.value;
    }
  }

  // A value that is not the user's was set by the app: a reset goes back to it.
  #noteAppValue(): void {
    if (this.#userValue === undefined || this.value !== this.#userValue) {
      this.#appValue = this.value;
      this.#userValue = undefined;
    }
  }

  // What opens: the time modes' popup a clock, every other mode's a calendar.
  #showIcon(): void {
    const mode = this.selectionMode;
    const icon = mode === 'time' ? CLOCK_ICON : mode === 'timeRange' ? TIME_RANGE_ICON : CALENDAR_ICON;

    if (this.#icon.innerHTML !== icon) {
      this.#icon.innerHTML = icon;
    }
  }

  // The picker shows as many sheets as its width takes, and a popover is only as wide as its content: so the width of
  // the sheets is given (the picker's least width of a sheet, 17.5em), at most the window's.
  #sizeCalendar(): void {
    const count = this.maxSheetCount;

    this.#calendar.style.width = count === 1 ? '' : `min(${count * SHEET_WIDTH_EM}em, calc(100dvw - 3rem))`;
  }

  #isDisabled(): boolean {
    return this.disabled || this.#host.formDisabled;
  }

  // Without the Popover API (a test's DOM) never open.
  #isOpen(): boolean {
    return 'showPopover' in this.#popup && this.#popup.matches(':popover-open');
  }

  #open(): void {
    if (!this.#isDisabled() && 'showPopover' in this.#popup && !this.#isOpen()) {
      this.#popup.showPopover();
    }
  }

  #close(): void {
    if (this.#isOpen()) {
      this.#popup.hidePopover();
    }
  }

  #toggle(): void {
    if (this.#isOpen()) {
      this.#popup.hidePopover();
    } else {
      this.#open();
    }
  }

  // A change in the picker (or a clear button): the field's events; done with one pick or a range's end.
  #userChange(value: string): void {
    this.#noteAppValue();
    this.value = value;
    this.#userValue = this.value;
    this.#userInvalid.edit();
    this.#host.requestUpdate();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));

    if (this.#isOpen() && isComplete(this.selectionMode, value)) {
      this.#popup.hidePopover();
    }
  }

  #locale(): string {
    return this.#host.i18n?.currentLocale() ?? FALLBACK_LOCALE;
  }

  // Only in a range mode; the Clear button only while something is picked.
  #renderFooter(value: string, locale: string): void {
    const mode = this.selectionMode;

    this.#footer.hidden = !mode.endsWith('Range');
    this.#picked.textContent = pickedText(value, mode, locale);
    this.#clearRange.textContent = createLocalizer(this.#host.i18n)('clearValue', null);
    this.#clearRange.hidden = value === '';
  }

  #validity(): FieldValidity | undefined {
    if (this.#isDisabled()) {
      return undefined;
    }

    if (this.error !== '') {
      return { flags: { customError: true }, message: this.error, shown: true };
    }

    if (this.#customMessage !== '') {
      return { flags: { customError: true }, message: this.#customMessage };
    }

    if (this.required && this.value === '') {
      return { flags: { valueMissing: true }, message: createLocalizer(this.#host.i18n)('valueMissing', null) };
    }

    return undefined;
  }

  #render(): void {
    this.#syncPicker();
    this.#syncValue();
    this.#noteAppValue();

    const validity = this.#validity();
    const disabled = this.#isDisabled();
    const value = this.value;
    const locale = this.#locale();

    this.#parts.render({
      label: this.label,
      description: this.description,
      required: this.required,
      message: this.#userInvalid.message(validity),
    });

    this.#showIcon();
    this.#sizeCalendar();
    this.#text.textContent = value === '' ? this.placeholder : formatDateValue(value, this.selectionMode, locale);
    this.#text.className = value === '' ? 'placeholder' : '';
    this.#button.disabled = disabled;
    this.#clear.hidden = this.required || disabled || value === '';
    this.#clear.setAttribute('aria-label', createLocalizer(this.#host.i18n)('clearValue', null));
    this.#renderFooter(value, locale);
    this.#frame.toggleAttribute('data-disabled', disabled);
    this.#frame.toggleAttribute('data-invalid', this.#userInvalid.marked(validity));
    setAttribute(this.#button, 'aria-required', this.required ? 'true' : null);
    setAttribute(this.#button, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(this.#button, 'aria-describedby', this.#parts.describedBy());

    if (disabled && this.#isOpen()) {
      this.#popup.hidePopover();
    }
  }
}

function same(before: readonly unknown[], after: readonly unknown[]): boolean {
  return before.every((each, index) => each === after[index]);
}

// What a range's footer shows: the range, or its start alone while the end is still to come ("Dec 4, 2026 – …").
function pickedText(value: string, mode: DatePickerSelectionMode, locale: string): string {
  if (value === '') {
    return '';
  }

  const text = formatDateValue(value, mode, locale);

  return value.includes(',') ? text : `${text} – …`;
}

// Done: a single mode with its value, a range with both ends; several values and times stay open for more.
function isComplete(mode: DatePickerSelectionMode, value: string): boolean {
  const count = value === '' ? 0 : value.split(',').length;

  if ((OPEN_MODES as readonly string[]).includes(mode)) {
    return false;
  }

  return mode.endsWith('Range') ? count === 2 : count === 1;
}

function isSheetCount(count: number): boolean {
  return Number.isInteger(count) && count >= 1 && count <= 3;
}

// A day like `2026-12-04`.
function isDay(value: string): boolean {
  try {
    return Temporal.PlainDate.from(value, { overflow: 'reject' }).toString() === value;
  } catch {
    return false;
  }
}

function plainDate(date: string): Temporal.PlainDate | null {
  return date === '' ? null : Temporal.PlainDate.from(date);
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);

  if (className !== '') {
    result.className = className;
  }

  return result;
}
