import type { I18nAdapter } from '../../index.js';
import type { FieldValidity } from '../shared/field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from '../shared/field-parts.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels, syncLabels } from '../shared/form-layout-channel.js';
import { createLocalizer, FALLBACK_LOCALE } from '../shared/texts.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { askUiConfig } from '../shared/ui-context.js';
import { formatNumber, isNumberDraft, parseNumber } from './locale-number.js';
import { numberFieldStyleSheet } from './styles.js';

export { NumberFieldElement };

const MINUS_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l14 0"/></svg>';

const PLUS_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5l0 14"/><path d="M5 12l14 0"/></svg>';

// A step button held down: the first repeat after `REPEAT_DELAY`, then every `REPEAT_INTERVAL` (ms).
const REPEAT_DELAY = 400;

const REPEAT_INTERVAL = 60;

// The insertions checked before they happen (typed, pasted, dropped, a correction); a composition is checked when it
// ends (its text is the input method's until then).
const CHECKED_INSERTIONS = new Set(['insertText', 'insertFromPaste', 'insertFromDrop', 'insertReplacementText']);

const OBSERVED_ATTRIBUTES = [
  'error',
  'label',
  'description',
  'placeholder',
  'value',
  'required',
  'disabled',
  'readonly',
  'min',
  'max',
  'step',
];

/**
 * A number field: a label, a description, a text input for a number in the adapter's locale (`1,234.5`, German
 * `1.234,5`), and its message. While the user types, the text is theirs; when it is committed (leaving the field,
 * Enter) a number is shown in the locale's form again. Only what may become a number can be typed or pasted: the
 * locale's digits, its separators, a minus where `min` is below 0. ArrowUp and ArrowDown step the value (by `step`, 1
 * without one), within `min` and `max`; with a `step`, buttons at the input's end too (− and +, held: repeated).
 *
 * `value` is a number, `null` for none; the form gets it as plain text (`1234.5`, `''` for none). Validity:
 * `setCustomValidity()`, `required`, a text that is no number (`badInput`), `min` (`rangeUnderflow`), `max`
 * (`rangeOverflow`). Form-associated, the message after the user-invalid rule, like the text field.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-number-field', NumberFieldElement);
 * ```
 *
 * Events: `input` on every change of the text by the user, `change` when the user commits it or steps the value.
 */
class NumberFieldElement extends HTMLElement {
  static readonly formAssociated = true;

  static readonly observedAttributes = OBSERVED_ATTRIBUTES;

  readonly #internals: ElementInternals;

  readonly #link: UiConfigLink;

  readonly #parts = new FieldParts();

  readonly #input: HTMLInputElement;

  readonly #control: HTMLDivElement;

  readonly #steps: HTMLDivElement;

  readonly #stepDown: HTMLButtonElement;

  readonly #stepUp: HTMLButtonElement;

  // The input's last text that may become a number: put back when a composition ends in one that may not.
  #lastText = '';

  #repeat: ReturnType<typeof setTimeout> | undefined;

  readonly #userInvalid = new UserInvalid(() => this.#internals.form?.noValidate === true);

  #value: number | null = null;

  // The user's text while it is not committed, or one that is no number; `null`: the input shows the value.
  #draft: string | null = null;

  // The value was set by the user or by the property: the attribute `value` no longer changes it (like an `<input>`).
  #dirtyValue = false;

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

    root.adoptedStyleSheets = [numberFieldStyleSheet(theme)];

    this.#input = document.createElement('input');
    this.#input.className = 'input';
    this.#input.id = 'control';
    this.#input.type = 'text';
    this.#input.autocomplete = 'off';
    this.#input.setAttribute('part', 'input');
    this.#stepDown = this.#stepButton(MINUS_ICON, -1);
    this.#stepUp = this.#stepButton(PLUS_ICON, 1);
    this.#steps = document.createElement('div');
    this.#steps.className = 'steps';
    this.#steps.append(this.#stepDown, this.#stepUp);
    this.#control = document.createElement('div');
    this.#control.className = 'control';
    this.#control.append(this.#input, this.#steps);
    root.append(this.#parts.label, this.#parts.description, this.#control, this.#parts.error);

    this.#input.addEventListener('beforeinput', (event) => {
      if (CHECKED_INSERTIONS.has(event.inputType) && !this.#mayBecomeNumber(this.#textAfter(event))) {
        event.preventDefault();
      }
    });

    // A safety net (a drop, where it lands is not known): a text that may not become a number is put back.
    this.#input.addEventListener('input', (event) => {
      if (!this.#mayBecomeNumber(this.#input.value)) {
        if (!(event instanceof InputEvent && event.isComposing)) {
          this.#input.value = this.#lastText;
        }

        return;
      }

      this.#lastText = this.#input.value;

      const parsed = parseNumber(this.#input.value, this.#locale());

      this.#draft = this.#input.value;
      this.#value = parsed ?? null;
      this.#dirtyValue = true;
      this.#userInvalid.edit();
      this.#render();
    });

    // Committed: a number is shown in the locale's form; the input's `change` does not leave the shadow root.
    this.#input.addEventListener('change', () => {
      this.#commit();
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });

    this.#input.addEventListener('compositionend', () => {
      if (!this.#mayBecomeNumber(this.#input.value)) {
        this.#input.value = this.#lastText;
      }
    });

    this.#input.addEventListener('blur', () => {
      if (this.#userInvalid.blur()) {
        this.#render();
      }
    });

    this.#input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing) {
        this.#commit();
        this.#internals.form?.requestSubmit();
      } else if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && !this.#input.readOnly) {
        event.preventDefault();
        this.#stepBy(event.key === 'ArrowUp' ? 1 : -1);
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
  }

  /** The number; `null` for none (also while the text is no number). Setting it is no change by the user. */
  get value(): number | null {
    return this.#value;
  }

  set value(value: number | null) {
    if (value !== null && !Number.isFinite(value)) {
      throw new RangeError(`Invalid value: ${String(value)} (a finite number, or null for none)`);
    }

    this.#value = value;
    this.#draft = null;
    this.#dirtyValue = true;
    this.#render();
  }

  /** The value of a new field and after a form's reset: the attribute `value`, a plain number (`1234.5`). */
  get defaultValue(): number | null {
    return plainNumber(this.getAttribute('value'));
  }

  set defaultValue(value: number | null) {
    if (value === null) {
      this.removeAttribute('value');
    } else {
      this.setAttribute('value', String(value));
    }
  }

  /** The least value; `-Infinity`: none. */
  get min(): number {
    return plainNumber(this.getAttribute('min')) ?? -Infinity;
  }

  set min(value: number) {
    this.#setLimit('min', value, -Infinity);
  }

  /** The greatest value; `Infinity`: none. */
  get max(): number {
    return plainNumber(this.getAttribute('max')) ?? Infinity;
  }

  set max(value: number) {
    this.#setLimit('max', value, Infinity);
  }

  /**
   * What the step buttons, ArrowUp and ArrowDown add or take away; more than 0. `null` (the default): no step buttons,
   * the arrows step by 1. Not a rule for the value.
   */
  get step(): number | null {
    const step = plainNumber(this.getAttribute('step'));

    return step !== null && step > 0 ? step : null;
  }

  set step(value: number | null) {
    if (value === null) {
      this.removeAttribute('step');

      return;
    }

    if (!(Number.isFinite(value) && value > 0)) {
      throw new RangeError(`Invalid step: ${String(value)} (a finite number above 0, or null for none)`);
    }

    this.setAttribute('step', String(value));
  }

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

  /** Read-only: shown and submitted, not changeable, not validated. */
  get readOnly(): boolean {
    return this.hasAttribute('readonly');
  }

  set readOnly(value: boolean) {
    this.toggleAttribute('readonly', Boolean(value));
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
    this.#stopRepeat();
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
    this.shadowRoot!.adoptedStyleSheets = [numberFieldStyleSheet(this.#link.theme)];
    this.#render();
  }

  #retranslate(): void {
    this.#render();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'value' && !this.#dirtyValue) {
      this.#value = this.defaultValue;
      this.#draft = null;
    }

    this.#render();
  }

  formResetCallback(): void {
    this.#value = this.defaultValue;
    this.#draft = null;
    this.#dirtyValue = false;
    this.#userInvalid.reset();
    this.#render();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#render();
  }

  #locale(): string {
    return this.#i18n?.currentLocale() ?? FALLBACK_LOCALE;
  }

  #setLimit(attribute: string, value: number, unset: number): void {
    if (Number.isNaN(value) || typeof value !== 'number') {
      throw new RangeError(`Invalid ${attribute}: ${String(value)} (a number)`);
    }

    if (value === unset) {
      this.removeAttribute(attribute);
    } else {
      this.setAttribute(attribute, String(value));
    }
  }

  // A text that is a number is shown in the locale's form; one that is not stays as typed (its message says so).
  #commit(): void {
    if (this.#draft !== null && parseNumber(this.#draft, this.#locale()) !== undefined) {
      this.#draft = null;
      this.#render();
    }
  }

  // Whether a text may be typed (a minus where `min` is below 0, or where the text has one already: a value set so).
  #mayBecomeNumber(text: string): boolean {
    return isNumberDraft(text, this.#locale(), this.min < 0 || /^[-−]/.test(this.#lastText));
  }

  // The input's text after an insertion; a drop only its own text (where it lands is not known).
  #textAfter(event: InputEvent): string {
    const input = this.#input;
    const data = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';

    if (event.inputType === 'insertFromDrop') {
      return data;
    }

    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;

    return input.value.slice(0, start) + data + input.value.slice(end);
  }

  // A step button: a press steps at once and keeps the focus where it is; held, it repeats. A click without a pointer
  // (a screen reader's) steps once.
  #stepButton(icon: string, direction: 1 | -1): HTMLButtonElement {
    const button = document.createElement('button');

    button.className = 'step-button';
    button.type = 'button';
    button.tabIndex = -1;
    button.innerHTML = icon;

    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || button.disabled) {
        return;
      }

      event.preventDefault();
      this.#stepBy(direction);
      this.#startRepeat(button, direction);
    });

    button.addEventListener('click', (event) => {
      if (event.detail === 0) {
        this.#stepBy(direction);
      }
    });

    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
      button.addEventListener(type, () => this.#stopRepeat());
    }

    return button;
  }

  #startRepeat(button: HTMLButtonElement, direction: 1 | -1): void {
    const tick = () => {
      if (button.disabled) {
        this.#stopRepeat();

        return;
      }

      this.#stepBy(direction);
      this.#repeat = setTimeout(tick, REPEAT_INTERVAL);
    };

    this.#stopRepeat();
    this.#repeat = setTimeout(tick, REPEAT_DELAY);
  }

  #stopRepeat(): void {
    clearTimeout(this.#repeat);
    this.#repeat = undefined;
  }

  // One step up or down from the value (from the limit or 0 without one), kept within `min` and `max`; at a limit,
  // nothing.
  #stepBy(direction: 1 | -1): void {
    const { min, max } = this;
    const step = this.step ?? 1;
    const start = this.#value ?? (Number.isFinite(min) && min > 0 ? min - direction * step : 0);
    // Rounded to the step's decimals: 0.1 + 0.2 is 0.3, not 0.30000000000000004.
    const decimals = (String(step).split('.')[1] ?? '').length;
    const next = Math.min(max, Math.max(min, Number((start + direction * step).toFixed(decimals))));

    if (next === this.#value && this.#draft === null) {
      return;
    }

    this.#value = next;
    this.#draft = null;
    this.#dirtyValue = true;
    this.#userInvalid.edit();
    this.#render();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // The first error and its message, or `undefined` when valid. A disabled or read-only field is not validated.
  #validity(): FieldValidity | undefined {
    if (this.disabled || this.#formDisabled || this.readOnly) {
      return undefined;
    }

    const text = createLocalizer(this.#i18n);
    const value = this.#value;
    const { min, max } = this;

    if (this.error !== '') {
      return { flags: { customError: true }, message: this.error, shown: true };
    }

    if (this.#customMessage !== '') {
      return { flags: { customError: true }, message: this.#customMessage };
    }

    if (this.#draft !== null && value === null && this.#draft.trim() !== '') {
      return { flags: { badInput: true }, message: text('badInput', null) };
    }

    if (this.required && value === null) {
      return { flags: { valueMissing: true }, message: text('valueMissing', null) };
    }

    if (value !== null && value < min) {
      return { flags: { rangeUnderflow: true }, message: text('rangeUnderflow', { min }) };
    }

    if (value !== null && value > max) {
      return { flags: { rangeOverflow: true }, message: text('rangeOverflow', { max }) };
    }

    return undefined;
  }

  #render(): void {
    const input = this.#input;
    const validity = this.#validity();
    const shown = this.#draft ?? (this.#value === null ? '' : formatNumber(this.#value, this.#locale()));

    this.#parts.render({
      label: this.label,
      description: this.description,
      required: this.required,
      message: this.#userInvalid.message(validity),
    });

    if (input.value !== shown) {
      input.value = shown;
    }

    this.#lastText = shown;
    input.disabled = this.disabled || this.#formDisabled;
    input.readOnly = this.readOnly;
    input.placeholder = this.placeholder;
    // The phone's keypad with a decimal separator; a minus only on the full keyboard.
    input.inputMode = this.min >= 0 ? 'decimal' : 'text';
    setAttribute(input, 'aria-required', this.required ? 'true' : null);
    setAttribute(input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(input, 'aria-describedby', this.#parts.describedBy());
    this.#renderSteps(input.disabled || input.readOnly);

    this.#internals.setFormValue(this.#value === null ? '' : String(this.#value));
    this.#internals.setValidity(validity?.flags ?? {}, validity?.message, input);
  }

  // The step buttons with a step: off at their limit, and while the field cannot be changed.
  #renderSteps(locked: boolean): void {
    const text = createLocalizer(this.#i18n);
    const value = this.#value;
    const shown = this.step !== null;

    this.#steps.hidden = !shown;
    setAttribute(this.#control, 'data-steps', shown ? '' : null);
    this.#stepDown.disabled = locked || (value !== null && value <= this.min);
    this.#stepUp.disabled = locked || (value !== null && value >= this.max);
    this.#stepDown.setAttribute('aria-label', text('stepDown', null));
    this.#stepUp.setAttribute('aria-label', text('stepUp', null));
  }
}

// A plain number (`1234.5`, as in an attribute), else `null`.
function plainNumber(value: string | null): number | null {
  if (value === null || value.trim() === '') {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}
