import type * as api from '../../api/elements/number-field/number-field-element.js';
import { createHost, faceComponent } from '../shared/component.js';
import type { FieldValidity } from '../shared/field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from '../shared/field-parts.js';
import { fieldProps, placeholderProp, readOnlyProp } from '../shared/field-props.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { labelsOfParent, noLayout, showLabels, syncLabels } from '../shared/form-layout-channel.js';
import { submitImplicitly } from '../shared/implicit-submit.js';
import { createLocalizer, FALLBACK_LOCALE } from '../shared/texts.js';
import { formatNumber, isNumberDraft, parseNumber } from './locale-number.js';
import { numberFieldStyles } from './styles.js';

export { NumberFieldElement };

const minusIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l14 0"/></svg>';

const plusIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5l0 14"/><path d="M5 12l14 0"/></svg>';

// A step button held down: the first repeat after `REPEAT_DELAY`, then every `REPEAT_INTERVAL` (ms).
const REPEAT_DELAY = 400;

const REPEAT_INTERVAL = 60;

// The insertions checked before they happen (typed, pasted, dropped, a correction); a composition is checked when it
// ends (its text is the input method's until then).
const checkedInsertions = new Set(['insertText', 'insertFromPaste', 'insertFromDrop', 'insertReplacementText']);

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
class NumberFieldElement extends faceComponent({
  props: {
    ...fieldProps,
    value: {
      type: Number,
      default: null as number | null,
      check: (value) => Number.isFinite(value),
      attr: {},
    },
    placeholder: placeholderProp,
    readOnly: readOnlyProp,
    min: {
      type: Number,
      default: -Infinity,
      check: (value) => !Number.isNaN(value),
      attr: { reflected: true },
    },
    max: {
      type: Number,
      default: Infinity,
      check: (value) => !Number.isNaN(value),
      attr: { reflected: true },
    },
    step: {
      type: Number,
      default: null as number | null,
      check: (value) => Number.isFinite(value) && value > 0,
      attr: { reflected: true },
    },
  },
  styles: numberFieldStyles,
  events: {
    input: {
      type: Event,
    },
    change: {
      type: Event,
    },
  },
}) implements api.NumberFieldElement {
  readonly #host = createHost(this, undefined, () => this.#validity());

  readonly #parts = new FieldParts(() => this.#host.theme.errorPlacement);

  readonly #input: HTMLInputElement;

  readonly #control: HTMLDivElement;

  readonly #steps: HTMLDivElement;

  readonly #stepDown: HTMLButtonElement;

  readonly #stepUp: HTMLButtonElement;

  // The input's last text that may become a number: put back when a composition ends in one that may not.
  #lastText = '';

  #repeat: ReturnType<typeof setTimeout> | undefined;

  readonly #userInvalid = new UserInvalid(() => this.#host.internals.form?.noValidate === true);

  // The user's text while it is not committed, or one that is no number; `null`: the input shows the value.
  #draft: string | null = null;

  // The value the draft was read as: another value (set by a script, a reset, the attribute) ends the draft.
  #draftValue: number | null = null;

  #customMessage = '';

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor() {
    super();

    this.#input = document.createElement('input');
    this.#input.className = 'input';
    this.#input.id = 'control';
    this.#input.type = 'text';
    this.#input.autocomplete = 'off';
    this.#input.setAttribute('part', 'input');
    this.#stepDown = this.#stepButton(minusIcon, -1);
    this.#stepUp = this.#stepButton(plusIcon, 1);
    this.#steps = document.createElement('div');
    this.#steps.className = 'steps';
    this.#steps.append(this.#stepDown, this.#stepUp);
    this.#control = document.createElement('div');
    this.#control.className = 'control';
    this.#control.append(this.#input, this.#steps);
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#parts.label, this.#parts.description, this.#control, this.#parts.error);

    this.#input.addEventListener('beforeinput', (event) => {
      if (checkedInsertions.has(event.inputType) && !this.#mayBecomeNumber(this.#textAfter(event))) {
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
      this.value = parseNumber(this.#input.value, this.#locale()) ?? null;
      this.#draft = this.#input.value;
      this.#draftValue = this.value;
      this.#userInvalid.edit();
      this.#host.requestUpdate();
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
        this.#host.requestUpdate();
      }
    });

    this.#input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing) {
        this.#commit();
        submitImplicitly(this.#host.internals.form);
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
      this.#host.requestUpdate();
      takeFocus(this.#input);
    });

    this.#host.addController({
      hostConnected: () => showLabels(this.#host.internals, labelsOfParent(this)),
      hostDisconnected: () => {
        showLabels(this.#host.internals, noLayout);
        this.#stopRepeat();
      },
      hostUpdate: () => this.#render(),
    });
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

  /** Whether the field is valid; fires `invalid` if not, but shows nothing. */
  override checkValidity(): boolean {
    this.#quiet = true;

    try {
      return super.checkValidity();
    } finally {
      this.#quiet = false;
    }
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#customMessage = String(message);
    this.#host.requestUpdate();
  }

  /** Selects the shown text from `start` to `end`, like an `<input>`'s. */
  setSelectionRange(start: number, end: number): void {
    this.#withText().setSelectionRange(start, end);
  }

  /** Where the selected text starts (the caret without a selection), like an `<input>`'s. */
  get selectionStart(): number | null {
    return this.#withText().selectionStart;
  }

  set selectionStart(value: number | null) {
    this.#withText().selectionStart = value;
  }

  /** Where the selected text ends, like an `<input>`'s. */
  get selectionEnd(): number | null {
    return this.#withText().selectionEnd;
  }

  set selectionEnd(value: number | null) {
    this.#withText().selectionEnd = value;
  }

  /** The direction the text was selected in, like an `<input>`'s. */
  get selectionDirection(): 'forward' | 'backward' | 'none' | null {
    return this.#withText().selectionDirection as 'forward' | 'backward' | 'none' | null;
  }

  set selectionDirection(value: 'forward' | 'backward' | 'none' | null) {
    this.#withText().selectionDirection = value;
  }

  /** Selects the whole text, like an `<input>`'s. */
  select(): void {
    this.#withText().select();
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    showLabels(this.#host.internals, placement);
  }

  override formResetCallback(): void {
    super.formResetCallback();
    this.#draft = null;
    this.#userInvalid.reset();
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') {
      this.value = plainNumber(state);
    }
  }

  #locale(): string {
    return this.#host.i18n?.currentLocale() ?? FALLBACK_LOCALE;
  }

  // A value that is not the draft's (set by a script, a reset, the attribute) ends the draft.
  #syncDraft(): void {
    if (this.#draft !== null && !Object.is(this.value, this.#draftValue)) {
      this.#draft = null;
    }
  }

  // A text that is a number is shown in the locale's form; one that is not stays as typed (its message says so).
  #commit(): void {
    if (this.#draft !== null && parseNumber(this.#draft, this.#locale()) !== undefined) {
      this.#draft = null;
      this.#host.requestUpdate();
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
    const start = this.value ?? (Number.isFinite(min) && min > 0 ? min - direction * step : 0);
    // Rounded to the step's decimals: 0.1 + 0.2 is 0.3, not 0.30000000000000004.
    const decimals = (String(step).split('.')[1] ?? '').length;
    const next = Math.min(max, Math.max(min, Number((start + direction * step).toFixed(decimals))));

    if (next === this.value && this.#draft === null) {
      return;
    }

    this.value = next;
    this.#draft = null;
    this.#userInvalid.edit();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // The first error and its message, or `undefined` when valid. A disabled or read-only field is not validated.
  #validity(): FieldValidity | undefined {
    this.#syncDraft();

    if (this.disabled || this.#host.formDisabled || this.readOnly) {
      return undefined;
    }

    const text = createLocalizer(this.#host.i18n);
    const value = this.value;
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

  // The text the input shows: the user's draft, else the value in the locale.
  #shownText(): string {
    return this.#draft ?? (this.value === null ? '' : formatNumber(this.value, this.#locale()));
  }

  // The input with the text it shows, also before a render: a selection is of that text, and putting it in later
  // moves the caret.
  #withText(): HTMLInputElement {
    const shown = this.#shownText();

    if (this.#input.value !== shown) {
      this.#input.value = shown;
      this.#lastText = shown;
    }

    return this.#input;
  }

  #render(): void {
    const input = this.#input;
    const validity = this.#validity();
    const shown = this.#shownText();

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
    input.disabled = this.disabled || this.#host.formDisabled;
    input.readOnly = this.readOnly;
    input.placeholder = this.placeholder;
    // The phone's keypad with a decimal separator; a minus only on the full keyboard.
    input.inputMode = this.min >= 0 ? 'decimal' : 'text';
    setAttribute(input, 'aria-required', this.required ? 'true' : null);
    setAttribute(input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(input, 'aria-describedby', this.#parts.describedBy());
    this.#renderSteps(input.disabled || input.readOnly);
  }

  // The step buttons with a step: off at their limit, and while the field cannot be changed.
  #renderSteps(locked: boolean): void {
    const text = createLocalizer(this.#host.i18n);
    const value = this.value;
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
