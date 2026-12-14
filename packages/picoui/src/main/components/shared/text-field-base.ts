import type { I18nAdapter } from '../../index.js';
import type { FieldValidity } from './field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from './field-parts.js';
import type { LabelsPlacement } from './form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels, syncLabels } from './form-layout-channel.js';
import { textFieldStyleSheet } from './text-field-styles.js';
import { createLocalizer } from './texts.js';
import { UiConfigLink } from './ui-config.js';
import { askUiConfig } from './ui-context.js';

export type { TextFieldKind };
export { readMaxRows, readRows, TextFieldBase };

// The fields of text: a line, an email address (with an envelope at the end), a password (with a button that shows
// it), several lines (a textarea that grows).
type TextFieldKind = 'text' | 'email' | 'password' | 'textarea';

// Bootstrap Icons' "envelope", filled like the date field's icons.
const ENVELOPE_ICON =
  '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1zm13 2.383-4.708 2.825L15 11.105zm-.034 6.876-5.64-3.471L8 9.583l-1.326-.795-5.64 3.47A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.741M1 11.105l4.708-2.897L1 5.383z"/></svg>';

// An email address after the HTML standard's rule (the browser's own for `<input type="email">`).
const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

const EYE_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6"/></svg>';

const EYE_OFF_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.585 10.587a2 2 0 0 0 2.829 2.828"/><path d="M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87"/><path d="M3 3l18 18"/></svg>';

const CLEAR_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>';

const DEFAULT_ROWS = 2;

// The attributes the field follows; each has its property (`readonly` is `readOnly`, `minlength` `minLength`, …).
const OBSERVED_ATTRIBUTES = [
  'error',
  'label',
  'description',
  'placeholder',
  'value',
  'required',
  'disabled',
  'readonly',
  'minlength',
  'maxlength',
  'autocomplete',
  'rows',
  'max-rows',
  'clearable',
];

/**
 * The internal base of the text field, the password field and the textarea field: the label, the description, the
 * control and its message, the value, the validity, the form. Its kind chooses the control.
 */
class TextFieldBase extends HTMLElement {
  static readonly formAssociated = true;

  static readonly observedAttributes = OBSERVED_ATTRIBUTES;

  readonly #internals: ElementInternals;

  readonly #link: UiConfigLink;

  readonly #parts = new FieldParts();

  readonly #kind: TextFieldKind;

  readonly #input: HTMLInputElement | HTMLTextAreaElement;

  // The password's button that shows it; `null` in the other kinds.
  readonly #reveal: HTMLButtonElement | null = null;

  #revealed = false;

  // The text field's clear button (with `clearable`); `null` in the other kinds.
  readonly #clear: HTMLButtonElement | null = null;

  readonly #userInvalid = new UserInvalid(() => this.#internals.form?.noValidate === true);

  #value = '';

  // The value was set by the user or by the property: the attribute `value` no longer changes it (like an `<input>`).
  #dirtyValue = false;

  #customMessage = '';

  #formDisabled = false;

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor(kind: TextFieldKind) {
    super();

    this.#kind = kind;

    this.#link = new UiConfigLink({ config: () => this.#configure(), texts: () => this.#retranslate() });

    const theme = this.#link.theme;
    this.#internals = this.attachInternals();

    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });

    root.adoptedStyleSheets = [textFieldStyleSheet(theme)];

    this.#input = document.createElement(kind === 'textarea' ? 'textarea' : 'input');
    this.#input.className = 'input';
    this.#input.id = 'control';
    this.#input.setAttribute('part', 'input');

    if (this.#input instanceof HTMLInputElement) {
      this.#input.type = kind === 'textarea' ? 'text' : kind;
    }

    let control: HTMLElement = this.#input;

    // The text field: a frame around the slot `start` (e.g. a select in front of the text), the input and the clear
    // button.
    if (kind === 'text') {
      const start = document.createElement('slot');

      start.name = 'start';
      control = document.createElement('div');
      control.className = 'frame';
      control.setAttribute('part', 'frame');
      this.#clear = this.#clearButton();
      control.append(start, this.#input, this.#clear);
    }

    // Something at the input's end, inside its frame: the password's button, the email's envelope.
    if (kind === 'password' || kind === 'email') {
      control = document.createElement('div');
      control.className = 'end-control';

      if (kind === 'password') {
        this.#reveal = this.#revealButton();
        control.append(this.#input, this.#reveal);
      } else {
        const icon = document.createElement('span');

        icon.className = 'end-icon';
        icon.innerHTML = ENVELOPE_ICON;
        control.append(this.#input, icon);
      }
    }

    root.append(this.#parts.label, this.#parts.description, control, this.#parts.error);

    this.#input.addEventListener('input', () => {
      this.#value = this.#clean(this.#input.value);
      this.#dirtyValue = true;
      this.#userInvalid.edit();
      this.#render();
      this.#fitHeight();
    });

    // The input's `change` does not leave the shadow root (it is not composed): the field fires its own.
    this.#input.addEventListener('change', () => {
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });

    this.#input.addEventListener('blur', () => {
      if (this.#userInvalid.blur()) {
        this.#render();
      }
    });

    // Enter submits the form, like in an `<input>` (the input itself is in no form: it is in the shadow root); in a
    // textarea it starts a new line.
    this.#input.addEventListener('keydown', (event) => {
      if (event instanceof KeyboardEvent && event.key === 'Enter' && !event.isComposing && kind !== 'textarea') {
        this.#internals.form?.requestSubmit();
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
      takeFocus(this.#input);
    });

    // A textarea's lines follow its width.
    if (kind === 'textarea' && typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => this.#fitHeight()).observe(this.#input);
    }
  }

  /** The value. Setting it does not count as a change by the user (no message shows). */
  get value(): string {
    return this.#value;
  }

  set value(value: string) {
    this.#value = this.#clean(String(value));
    this.#dirtyValue = true;
    this.#render();
    this.#fitHeight();
  }

  /** The value of a new field and after a form's reset: the attribute `value`. */
  get defaultValue(): string {
    return this.getAttribute('value') ?? '';
  }

  set defaultValue(value: string) {
    this.setAttribute('value', value);
  }

  /** The name of the value in the form's data: the attribute `name`. */
  get name(): string {
    return this.getAttribute('name') ?? '';
  }

  set name(value: string) {
    this.setAttribute('name', value);
  }

  /** The label above the input; none when empty. */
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

  /** A note between the label and the input; none when empty. */
  get description(): string {
    return this.getAttribute('description') ?? '';
  }

  set description(value: string) {
    this.setAttribute('description', value);
  }

  get placeholder(): string {
    return this.getAttribute('placeholder') ?? '';
  }

  set placeholder(value: string) {
    this.setAttribute('placeholder', value);
  }

  /**
   * The input's `autocomplete`: `'off'` by default (no suggestions of the browser), also for an empty attribute;
   * suggestions with a value (`'on'`, `'email'`, `'current-password'`, `'new-password'`, …).
   */
  get autocomplete(): string {
    return this.getAttribute('autocomplete') || 'off';
  }

  set autocomplete(value: string) {
    this.setAttribute('autocomplete', value);
  }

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

  /** Read-only: shown and submitted, not changeable, not validated (like an `<input readonly>`). */
  get readOnly(): boolean {
    return this.hasAttribute('readonly');
  }

  set readOnly(value: boolean) {
    this.toggleAttribute('readonly', Boolean(value));
  }

  /**
   * A clear button (×) at the input's end while it has a value (not while it is required, disabled or read-only).
   * Only the text field.
   */
  get clearable(): boolean {
    return this.hasAttribute('clearable');
  }

  set clearable(value: boolean) {
    this.toggleAttribute('clearable', Boolean(value));
  }

  /** The fewest characters of a value that is not empty; `0`: no minimum. */
  get minLength(): number {
    return lengthAttribute(this.getAttribute('minlength'), 0);
  }

  set minLength(value: number) {
    this.#setLength('minlength', value, 0);
  }

  /** The most characters; `Infinity`: no maximum. The user cannot type more. */
  get maxLength(): number {
    return lengthAttribute(this.getAttribute('maxlength'), Infinity);
  }

  set maxLength(value: number) {
    this.#setLength('maxlength', value, Infinity);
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

  /** The message of the field's first error, in the adapter's language; `''` when valid. */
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

  /** Selects the text from `start` to `end`, like an `<input>`'s (e.g. a file's name without its extension). */
  setSelectionRange(start: number, end: number): void {
    this.#input.setSelectionRange(start, end);
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    showLabels(this.#internals, placement);
  }

  connectedCallback(): void {
    showLabels(this.#internals, labelsOfParent(this));
    this.#link.connect(this);
    this.#render();
    this.#fitHeight();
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

  // A provider's new adapter or theme.
  #configure(): void {
    this.shadowRoot!.adoptedStyleSheets = [textFieldStyleSheet(this.#link.theme)];
    this.#render();
    this.#fitHeight();
  }

  #retranslate(): void {
    this.#render();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'value' && !this.#dirtyValue) {
      this.#value = this.#clean(this.defaultValue);
    }

    this.#render();
    this.#fitHeight();
  }

  formResetCallback(): void {
    this.#value = this.#clean(this.defaultValue);
    this.#dirtyValue = false;
    this.#revealed = false;
    this.#userInvalid.reset();
    this.#render();
    this.#fitHeight();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#render();
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') {
      this.value = state;
    }
  }

  #setLength(attribute: string, value: number, unset: number): void {
    const length = Number(value);

    if (!(length >= 0)) {
      throw new RangeError(`The ${attribute} must not be negative: ${value}`);
    }

    if (length === unset) {
      this.removeAttribute(attribute);
    } else {
      this.setAttribute(attribute, String(Math.floor(length)));
    }
  }

  // The first error and its message, or `undefined` when valid. A disabled or read-only field is not validated.
  #validity(): FieldValidity | undefined {
    if (this.disabled || this.#formDisabled || this.readOnly) {
      return undefined;
    }

    const text = createLocalizer(this.#i18n);
    const value = this.#value;
    const { minLength, maxLength } = this;

    if (this.error !== '') {
      return { flags: { customError: true }, message: this.error, shown: true };
    }

    if (this.#customMessage !== '') {
      return { flags: { customError: true }, message: this.#customMessage };
    }

    if (this.required && value === '') {
      return { flags: { valueMissing: true }, message: text('valueMissing', null) };
    }

    if (this.#kind === 'email' && value !== '' && !EMAIL_PATTERN.test(value)) {
      return { flags: { typeMismatch: true }, message: text('typeMismatchEmail', null) };
    }

    if (value !== '' && value.length < minLength) {
      return { flags: { tooShort: true }, message: text('tooShort', { count: minLength }) };
    }

    if (value.length > maxLength) {
      return { flags: { tooLong: true }, message: text('tooLong', { count: maxLength }) };
    }

    return undefined;
  }

  #render(): void {
    const input = this.#input;
    const validity = this.#validity();

    this.#parts.render({
      label: this.label,
      description: this.description,
      required: this.required,
      message: this.#userInvalid.message(validity),
    });

    if (input.value !== this.#value) {
      input.value = this.#value;
    }

    input.disabled = this.disabled || this.#formDisabled;
    input.readOnly = this.readOnly;
    input.placeholder = this.placeholder;
    input.setAttribute('autocomplete', this.autocomplete);
    setAttribute(input, 'maxlength', Number.isFinite(this.maxLength) ? String(this.maxLength) : null);
    setAttribute(input, 'aria-required', this.required ? 'true' : null);
    setAttribute(input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(input, 'aria-describedby', this.#parts.describedBy());

    if (input instanceof HTMLTextAreaElement) {
      input.rows = readRows(this);
    }

    if (this.#clear !== null) {
      this.#clear.hidden = !this.clearable || this.required || input.disabled || this.readOnly || this.#value === '';
      this.#clear.setAttribute('aria-label', createLocalizer(this.#i18n)('clearValue', null));
    }

    if (input instanceof HTMLInputElement && this.#reveal !== null) {
      input.type = this.#revealed ? 'text' : 'password';
      this.#reveal.innerHTML = this.#revealed ? EYE_OFF_ICON : EYE_ICON;
      this.#reveal.setAttribute('aria-pressed', String(this.#revealed));
      this.#reveal.setAttribute('aria-label', createLocalizer(this.#i18n)('showPassword', null));
      this.#reveal.disabled = input.disabled;
    }

    this.#internals.setFormValue(this.#value);
    this.#internals.setValidity(validity?.flags ?? {}, validity?.message, input);
  }

  // An email address without spaces at its ends (like the browser's email input, which drops them).
  #clean(text: string): string {
    return this.#kind === 'email' ? text.trim() : text;
  }

  // The clear button: empties the field like the user's typing would (its events), the focus stays in the input, and
  // Tab passes it by.
  #clearButton(): HTMLButtonElement {
    const button = document.createElement('button');

    button.className = 'clear-button';
    button.type = 'button';
    button.tabIndex = -1;
    button.innerHTML = CLEAR_ICON;
    button.addEventListener('pointerdown', (event) => event.preventDefault());

    button.addEventListener('click', () => {
      this.#value = '';
      this.#dirtyValue = true;
      this.#userInvalid.edit();
      this.#render();
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });

    return button;
  }

  // The password's button: shows or hides it; a press keeps the focus in the input, and Tab passes it by.
  #revealButton(): HTMLButtonElement {
    const button = document.createElement('button');

    button.className = 'reveal-button';
    button.type = 'button';
    button.tabIndex = -1;
    button.addEventListener('pointerdown', (event) => event.preventDefault());

    button.addEventListener('click', () => {
      this.#revealed = !this.#revealed;
      this.#render();
    });

    return button;
  }

  // A textarea as high as its lines: at least `rows`, at most `maxRows` (then it scrolls). By script: not every
  // browser has `field-sizing: content`. Nothing where nothing is laid out (no line height).
  #fitHeight(): void {
    const input = this.#input;

    if (!(input instanceof HTMLTextAreaElement) || !input.isConnected) {
      return;
    }

    const style = getComputedStyle(input);
    const lineHeight = Number.parseFloat(style.lineHeight);

    if (!Number.isFinite(lineHeight)) {
      return;
    }

    const padding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
    const border = Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth);
    const rows = readRows(this);
    const maxRows = Math.max(rows, readMaxRows(this));

    input.style.height = 'auto';

    const content = input.scrollHeight - padding;
    const height = Math.min(Math.max(content, rows * lineHeight), maxRows * lineHeight);

    input.style.height = `${height + padding + border}px`;
    setAttribute(input, 'data-scrolls', content > maxRows * lineHeight ? '' : null);
  }
}

// A textarea's least number of lines: `2` without a valid attribute (a whole number of at least 1).
function readRows(element: HTMLElement): number {
  const rows = Number.parseInt(element.getAttribute('rows') ?? '', 10);

  return rows >= 1 ? rows : DEFAULT_ROWS;
}

// A textarea's most lines: `Infinity` (none) without a valid attribute.
function readMaxRows(element: HTMLElement): number {
  const rows = Number.parseInt(element.getAttribute('max-rows') ?? '', 10);

  return rows >= 1 ? rows : Infinity;
}

// A missing or invalid attribute is the default.
function lengthAttribute(value: string | null, unset: number): number {
  const length = value === null ? Number.NaN : Number.parseInt(value, 10);

  return Number.isNaN(length) || length < 0 ? unset : length;
}
