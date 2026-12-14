import type { I18nAdapter } from '../../index.js';
import type { FieldValidity } from '../shared/field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from '../shared/field-parts.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels, syncLabels } from '../shared/form-layout-channel.js';
import { createLocalizer, FALLBACK_LOCALE } from '../shared/texts.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { askUiConfig } from '../shared/ui-context.js';
import { constant } from '../shared/utils.js';
import type { DatePicker, DatePickerSelectionMode } from './date-picker/index.js';
import { createDatePicker } from './date-picker/index.js';
import { formatDateValue } from './format-date-value.js';
import { dateFieldStyleSheet, pickerThemeOf } from './styles.js';

export { DateFieldElement };

const OBSERVED_ATTRIBUTES = [
  'error',
  'label',
  'description',
  'placeholder',
  'required',
  'disabled',
  'selection-mode',
  'min-date',
  'max-date',
  'max-sheet-count',
];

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

// Each field's anchor name (the popover is placed at its button); unique on the page.
let anchorCount = 0;

/**
 * A date field: a button with the value in the locale ("Dec 4, 2026", "Week 49, 2026", "Dec 1 – 14, 2026"), which
 * opens the date picker (`@local/picoui/date-picker`) in a popover. Every mode of the picker (`selectionMode`: dates, weeks,
 * months, quarters, years, times; one, several or a range); its value is the picker's text (`2026-12-04`, `2026-W49`,
 * `2026-12-01,2026-12-14`), also in the form.
 *
 * A single mode closes the popover on the pick, a range with its end; several values and times keep it open (a click
 * outside or Escape closes it). A field that is not `required` has a button that clears it.
 *
 * Like the text field: a label, a description, the message after the user-invalid rule, form-associated (a form's
 * reset goes back to the value the app set last).
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-date-field', DateFieldElement);
 * ```
 *
 * Events: `input` and `change` on every change of the value by the user.
 */
class DateFieldElement extends HTMLElement {
  static readonly formAssociated = true;

  static readonly observedAttributes = OBSERVED_ATTRIBUTES;

  readonly #internals: ElementInternals;

  readonly #link: UiConfigLink;

  readonly #parts = new FieldParts();

  readonly #userInvalid = new UserInvalid(() => this.#internals.form?.noValidate === true);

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

  // The value the app set last: a form's reset goes back to it.
  #defaultValue = '';

  #customMessage = '';

  #formDisabled = false;

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor() {
    super();

    this.#link = new UiConfigLink({ config: () => this.#configure(), texts: () => this.#retranslate() });

    const theme = this.#link.theme;

    this.#internals = this.attachInternals();

    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    const anchor = `--date-field-${++anchorCount}`;

    root.adoptedStyleSheets = [dateFieldStyleSheet(theme)];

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
    this.#showIcon();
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
    root.append(this.#parts.label, this.#parts.description, this.#frame, this.#parts.error, this.#popup);

    this.#picker = this.#createPicker('');

    this.#picker.render(this.#calendar);

    this.#button.addEventListener('click', () => this.#toggle());
    this.#button.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' && !this.#isOpen()) {
        event.preventDefault();
        this.#open();
      }
    });

    this.#button.addEventListener('blur', () => {
      if (!this.#isOpen() && this.#userInvalid.blur()) {
        this.#render();
      }
    });

    // A press keeps the focus where it is.
    this.#clear.addEventListener('pointerdown', (event) => event.preventDefault());
    this.#clear.addEventListener('click', () => {
      this.#picker.value = '';
      this.#userChange('');
    });

    this.#clearRange.addEventListener('click', () => {
      this.#picker.value = '';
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
          this.#render();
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
      this.#render();
      takeFocus(this.#button);
    });
  }

  /**
   * The picker's text: `2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`, `14:30`, `2026-12-04T14:30`; several
   * comma-separated, a range its two ends; `''` for none. What does not fit the mode is left out. Setting it is no
   * change by the user.
   */
  get value(): string {
    return this.#picker.value;
  }

  set value(value: string) {
    this.#picker.value = String(value);
    this.#defaultValue = this.#picker.value;
    this.#render();
  }

  /** What is picked (the date picker's modes): `date` by default (also for a missing or invalid attribute). */
  get selectionMode(): DatePickerSelectionMode {
    const mode = this.getAttribute('selection-mode');

    return SELECTION_MODES.includes(mode as DatePickerSelectionMode) ? mode as DatePickerSelectionMode : 'date';
  }

  set selectionMode(mode: DatePickerSelectionMode) {
    if (!SELECTION_MODES.includes(mode)) {
      throw new RangeError(`Invalid selectionMode: ${String(mode)} (one of ${SELECTION_MODES.join(', ')})`);
    }

    this.setAttribute('selection-mode', mode);
  }

  /** The first selectable day (`2026-01-01`); `''` for none (also for an invalid attribute). */
  get minDate(): string {
    return dateAttribute(this.getAttribute('min-date'));
  }

  set minDate(date: string) {
    this.#setDate('min-date', date);
  }

  /** The last selectable day (`2026-12-31`); `''` for none (also for an invalid attribute). */
  get maxDate(): string {
    return dateAttribute(this.getAttribute('max-date'));
  }

  set maxDate(date: string) {
    this.#setDate('max-date', date);
  }

  /**
   * The most calendar sheets side by side (consecutive months, years, …), from 1 to 3, as many as fit: `1` by default
   * (also for a missing or invalid attribute); anything else throws a `RangeError`.
   */
  get maxSheetCount(): number {
    const count = Number(this.getAttribute('max-sheet-count'));

    return isSheetCount(count) ? count : 1;
  }

  set maxSheetCount(count: number) {
    if (!isSheetCount(count)) {
      throw new RangeError(`Invalid maxSheetCount: ${String(count)} (a whole number from 1 to 3)`);
    }

    this.setAttribute('max-sheet-count', String(count));
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }

  set name(value: string) {
    this.setAttribute('name', value);
  }

  /** The label above the field; none when empty. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }

  set label(value: string) {
    this.setAttribute('label', value);
  }

  /**
   * An error of the app's form (e.g. its schema's or the server's), shown at once, not after the user-invalid rule;
   * it counts as a custom error (an invalid form is not submitted) until set to `''`. The attribute `error`.
   */
  get error(): string {
    return this.getAttribute('error') ?? '';
  }

  set error(value: string) {
    this.setAttribute('error', value);
  }

  /** A note between the label and the field; none when empty. */
  get description(): string {
    return this.getAttribute('description') ?? '';
  }

  set description(value: string) {
    this.setAttribute('description', value);
  }

  /** Shown while there is no value. */
  get placeholder(): string {
    return this.getAttribute('placeholder') ?? '';
  }

  set placeholder(value: string) {
    this.setAttribute('placeholder', value);
  }

  /** A value is needed; a required field has no clear button. */
  get required(): boolean {
    return this.hasAttribute('required');
  }

  set required(value: boolean) {
    this.toggleAttribute('required', Boolean(value));
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value));
  }

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  get validity(): ValidityState {
    return this.#internals.validity;
  }

  /** The message of the field's error, in the adapter's language; `''` when valid. */
  get validationMessage(): string {
    return this.#validity()?.message ?? '';
  }

  get willValidate(): boolean {
    return this.#internals.willValidate;
  }

  /** Whether the field is valid; fires `invalid` if not, but shows nothing. */
  checkValidity(): boolean {
    this.#quiet = true;

    try {
      return this.#internals.checkValidity();
    } finally {
      this.#quiet = false;
    }
  }

  /** Whether the field is valid; if not, shows its message and takes the focus. */
  reportValidity(): boolean {
    return this.#internals.reportValidity();
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#customMessage = String(message);
    this.#render();
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    showLabels(this.#internals, placement);
  }

  connectedCallback(): void {
    showLabels(this.#internals, labelsOfParent(this));
    this.#link.connect(this);
    this.#render();
  }

  disconnectedCallback(): void {
    showLabels(this.#internals, NO_LAYOUT);
    this.#link.disconnect();
  }

  /** Internal: asks the provider again. */
  [askUiConfig](): void {
    this.#link.ask();
  }

  get #i18n(): I18nAdapter | undefined {
    return this.#link.i18n;
  }

  // A provider's new adapter or theme: the look anew, and a new picker (it takes them only when made).
  #configure(): void {
    this.shadowRoot!.adoptedStyleSheets = [dateFieldStyleSheet(this.#link.theme)];
    const value = this.#picker.value;

    this.#picker.destroy();
    this.#picker = this.#createPicker(value);
    this.#picker.render(this.#calendar);
    this.#render();
  }

  #retranslate(): void {
    this.#render();
  }

  // The picker with the field's properties.
  #createPicker(value: string): DatePicker {
    return createDatePicker({
      highlightCurrent: true,
      selectionMode: this.selectionMode,
      minDate: plainDate(this.minDate),
      maxDate: plainDate(this.maxDate),
      maxSheetCount: this.maxSheetCount,
      value,
      theme: pickerThemeOf(this.#link.theme),
      i18n: this.#i18n,
      onChange: (value) => this.#userChange(value),
    });
  }

  // What opens: the time modes' popup a clock, every other mode's a calendar.
  #showIcon(): void {
    const mode = this.selectionMode;

    this.#icon.innerHTML = mode === 'time' ? CLOCK_ICON : mode === 'timeRange' ? TIME_RANGE_ICON : CALENDAR_ICON;
  }

  attributeChangedCallback(name: string): void {
    if (name === 'selection-mode') {
      this.#picker.update({ selectionMode: this.selectionMode });
      this.#showIcon();
    } else if (name === 'min-date' || name === 'max-date') {
      this.#picker.update({ minDate: plainDate(this.minDate), maxDate: plainDate(this.maxDate) });
    } else if (name === 'max-sheet-count') {
      this.#picker.update({ maxSheetCount: this.maxSheetCount });
      this.#sizeCalendar();
    }

    this.#render();
  }

  formResetCallback(): void {
    this.#picker.value = this.#defaultValue;
    this.#userInvalid.reset();
    this.#render();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#render();
  }

  #setDate(attribute: string, date: string): void {
    if (date === '') {
      this.removeAttribute(attribute);

      return;
    }

    if (dateAttribute(date) === '') {
      throw new RangeError(`Invalid ${attribute}: ${date} (a day like 2026-12-04, or '' for none)`);
    }

    this.setAttribute(attribute, date);
  }

  // The picker shows as many sheets as its width takes, and a popover is only as wide as its content: so the width of
  // the sheets is given (the picker's least width of a sheet, 17.5em), at most the window's.
  #sizeCalendar(): void {
    const count = this.maxSheetCount;

    this.#calendar.style.width = count === 1 ? '' : `min(${count * SHEET_WIDTH_EM}em, calc(100dvw - 3rem))`;
  }

  #isDisabled(): boolean {
    return this.disabled || this.#formDisabled;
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

  // A change in the picker (or the clear button): the field's events; done with one pick or a range's end.
  #userChange(value: string): void {
    this.#userInvalid.edit();
    this.#render();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));

    if (this.#isOpen() && isComplete(this.selectionMode, value)) {
      this.#popup.hidePopover();
    }
  }

  // Only in a range mode; the Clear button only while something is picked.
  #renderFooter(value: string, locale: string): void {
    const mode = this.selectionMode;

    this.#footer.hidden = !mode.endsWith('Range');
    this.#picked.textContent = pickedText(value, mode, locale);
    this.#clearRange.textContent = createLocalizer(this.#i18n)('clearValue', null);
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
      return { flags: { valueMissing: true }, message: createLocalizer(this.#i18n)('valueMissing', null) };
    }

    return undefined;
  }

  #render(): void {
    const validity = this.#validity();
    const disabled = this.#isDisabled();
    const value = this.value;
    const locale = this.#i18n?.currentLocale() ?? FALLBACK_LOCALE;

    this.#parts.render({
      label: this.label,
      description: this.description,
      required: this.required,
      message: this.#userInvalid.message(validity),
    });

    this.#text.textContent = value === '' ? this.placeholder : formatDateValue(value, this.selectionMode, locale);
    this.#text.className = value === '' ? 'placeholder' : '';
    this.#button.disabled = disabled;
    this.#clear.hidden = this.required || disabled || value === '';
    this.#clear.setAttribute('aria-label', createLocalizer(this.#i18n)('clearValue', null));
    this.#renderFooter(value, locale);
    this.#frame.toggleAttribute('data-disabled', disabled);
    this.#frame.toggleAttribute('data-invalid', this.#userInvalid.marked(validity));
    setAttribute(this.#button, 'aria-required', this.required ? 'true' : null);
    setAttribute(this.#button, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(this.#button, 'aria-describedby', this.#parts.describedBy());

    if (disabled && this.#isOpen()) {
      this.#popup.hidePopover();
    }

    this.#internals.setFormValue(value);
    this.#internals.setValidity(validity?.flags ?? {}, validity?.message, this.#button);
  }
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

// A day like `2026-12-04`, else `''`.
function dateAttribute(value: string | null): string {
  if (value === null) {
    return '';
  }

  try {
    return Temporal.PlainDate.from(value, { overflow: 'reject' }).toString() === value ? value : '';
  } catch {
    return '';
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
