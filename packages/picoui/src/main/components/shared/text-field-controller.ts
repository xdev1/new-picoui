import type { EventDefinitions, FaceComponent, FaceHost, PropDefinitions, ReactiveController } from './component.js';
import { createHost } from './component.js';
import type { FieldValidity } from './field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from './field-parts.js';
import type { FieldValues } from './field-props.js';
import { fieldProps, placeholderProp, readOnlyProp } from './field-props.js';
import type { LabelsPlacement } from './form-layout-channel.js';
import { labelsOfParent, noLayout, showLabels } from './form-layout-channel.js';
import { submitImplicitly } from './implicit-submit.js';
import { createLocalizer } from './texts.js';
import { constant } from './utils.js';

export type { SelectionDirection, TextFieldElementType, TextFieldEvents, TextFieldKind, TextFieldValues };
export { TextFieldController, textFieldEvents, textFieldProps };

// The fields of text: a line, an email address (with an envelope at the end), a password (with a button that shows
// it), several lines (a textarea that grows).
// The direction of an input's selection; `null` where the input has none (`<input type="email">`).
type SelectionDirection = 'forward' | 'backward' | 'none' | null;

type TextFieldKind = 'text' | 'email' | 'password' | 'textarea';

/** The props every field of text has. */
type TextFieldValues = FieldValues & {
  value: string;
  placeholder: string;
  autocomplete: string;
  readOnly: boolean;
  minLength: number;
  maxLength: number;
};

/** The events every field of text fires. */
type TextFieldEvents = {
  input: Event;
  change: Event;
};

/** A field of text, as its controller sees it: the props of every kind, and those of some. */
type TextFieldElementType = FaceComponent & TextFieldValues & {
  readonly clearable?: boolean;
  readonly rows?: number;
  readonly maxRows?: number;
};

// Bootstrap Icons' "envelope", filled like the date field's icons.
const envelopeIcon =
  '<svg viewBox="0 0 16 16" overflow="visible" fill="currentColor" aria-hidden="true"><path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1zm13 2.383-4.708 2.825L15 11.105zm-.034 6.876-5.64-3.471L8 9.583l-1.326-.795-5.64 3.47A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.741M1 11.105l4.708-2.897L1 5.383z"/></svg>';

// An email address after the HTML standard's rule (the browser's own for `<input type="email">`).
const emailPattern =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

const eyeIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6"/></svg>';

const eyeOffIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.585 10.587a2 2 0 0 0 2.829 2.828"/><path d="M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87"/><path d="M3 3l18 18"/></svg>';

const clearIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>';

const DEFAULT_ROWS = 2;

/** The props table of every field of text; a kind spreads it and adds its own. */
const textFieldProps: PropDefinitions<TextFieldValues> = constant({
  ...fieldProps,
  value: {
    type: String,
    default: '',
    attr: {},
  },
  placeholder: placeholderProp,
  autocomplete: {
    type: String,
    default: 'off',
    check: (value) => value !== '',
    attr: { reflected: true },
  },
  readOnly: readOnlyProp,
  minLength: {
    type: Number,
    default: 0,
    check: (value) => value >= 0,
    attr: { name: 'minlength', reflected: true },
  },
  maxLength: {
    type: Number,
    default: Infinity,
    check: (value) => value >= 0,
    attr: { name: 'maxlength', reflected: true },
  },
});

/** The events every field of text fires. */
const textFieldEvents: EventDefinitions<TextFieldEvents> = {
  input: {
    type: Event,
  },
  change: {
    type: Event,
  },
};

/**
 * What every field of text does, by its kind: its shadow DOM (the label, the description, the control, its message),
 * the user's typing, its validity, the user-invalid rule, the form layout's placement of its label. The element keeps
 * it as its `#field`, its props are the element's, and the members that are no props call it.
 */
class TextFieldController implements ReactiveController {
  readonly #element: TextFieldElementType;

  readonly #kind: TextFieldKind;

  readonly #host: FaceHost;

  readonly #parts: FieldParts;

  readonly #input: HTMLInputElement | HTMLTextAreaElement;

  // The password's button that shows it; `null` in the other kinds.
  readonly #reveal: HTMLButtonElement | null = null;

  // The text field's clear button (with `clearable`); `null` in the other kinds.
  readonly #clear: HTMLButtonElement | null = null;

  readonly #userInvalid: UserInvalid;

  #revealed = false;

  #customMessage = '';

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor(element: TextFieldElementType, kind: TextFieldKind) {
    this.#element = element;
    this.#kind = kind;
    this.#host = createHost(element, undefined, () => this.#validity());
    this.#parts = new FieldParts(() => this.#host.theme.errorPlacement);
    this.#userInvalid = new UserInvalid(() => this.#host.internals.form?.noValidate === true);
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
        icon.innerHTML = envelopeIcon;
        control.append(this.#input, icon);
      }
    }

    // The host made the shadow root for the element's stylesheet.
    element.shadowRoot!.append(this.#parts.label, this.#parts.description, control, this.#parts.error);

    this.#input.addEventListener('input', () => {
      element.value = this.#input.value;
      this.#userInvalid.edit();
      this.#host.requestUpdate();
    });

    // The input's `change` does not leave the shadow root (it is not composed): the field fires its own.
    this.#input.addEventListener('change', () => {
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });

    this.#input.addEventListener('blur', () => {
      if (this.#userInvalid.blur()) {
        this.#host.requestUpdate();
      }
    });

    // Enter submits the form, like in an `<input>` (the input itself is in no form: it is in the shadow root); in a
    // textarea it starts a new line.
    this.#input.addEventListener('keydown', (event) => {
      if (event instanceof KeyboardEvent && event.key === 'Enter' && !event.isComposing && kind !== 'textarea') {
        submitImplicitly(this.#host.internals.form);
      }
    });

    // The field shows its message itself, so not the browser's bubble; the first invalid field takes the focus.
    element.addEventListener('invalid', (event) => {
      if (this.#quiet) {
        return;
      }

      event.preventDefault();
      this.#userInvalid.report();
      this.#host.requestUpdate();
      takeFocus(this.#input);
    });

    this.#host.addController(this);
  }

  /** The value of a new field and after a form's reset: the attribute `value`. */
  get defaultValue(): string {
    return this.#element.getAttribute('value') ?? '';
  }

  set defaultValue(value: string) {
    this.#element.setAttribute('value', value);
  }

  hostConnected(): void {
    showLabels(this.#host.internals, labelsOfParent(this.#element));
  }

  hostDisconnected(): void {
    showLabels(this.#host.internals, noLayout);
  }

  hostUpdate(): void {
    this.#render();
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#customMessage = String(message);
    this.#host.requestUpdate();
  }

  /** Selects the text from `start` to `end`, like an `<input>`'s. */
  setSelectionRange(start: number, end: number): void {
    this.#withValue().setSelectionRange(start, end);
  }

  get selectionStart(): number | null {
    return this.#withValue().selectionStart;
  }

  set selectionStart(value: number | null) {
    this.#withValue().selectionStart = value;
  }

  get selectionEnd(): number | null {
    return this.#withValue().selectionEnd;
  }

  set selectionEnd(value: number | null) {
    this.#withValue().selectionEnd = value;
  }

  get selectionDirection(): SelectionDirection {
    return this.#withValue().selectionDirection as SelectionDirection;
  }

  set selectionDirection(value: SelectionDirection) {
    this.#withValue().selectionDirection = value;
  }

  select(): void {
    this.#withValue().select();
  }

  // The input with the element's value, also before a render (a field not connected yet): a selection is of its text,
  // and putting the value in later moves the caret.
  #withValue(): HTMLInputElement | HTMLTextAreaElement {
    if (this.#input.value !== this.#element.value) {
      this.#input.value = this.#element.value;
    }

    return this.#input;
  }

  /** Runs the element's `checkValidity()`: its `invalid` shows nothing (like the browser's). */
  quietly(check: () => boolean): boolean {
    this.#quiet = true;

    try {
      return check();
    } finally {
      this.#quiet = false;
    }
  }

  /** A form's reset: the password hidden again, the message forgotten (the base resets the value). */
  reset(): void {
    this.#revealed = false;
    this.#userInvalid.reset();
    this.#host.requestUpdate();
  }

  /** The browser restores the value (the back button, autofill of a session). */
  restore(state: unknown): void {
    if (typeof state === 'string') {
      this.#element.value = state;
    }
  }

  /** Its form layout's placement of the label changed. */
  syncLabels(placement: LabelsPlacement): void {
    showLabels(this.#host.internals, placement);
  }

  // The first error and its message, or `undefined` when valid. A disabled or read-only field is not validated.
  #validity(): FieldValidity | undefined {
    const element = this.#element;

    if (element.disabled || this.#host.formDisabled || element.readOnly) {
      return undefined;
    }

    const text = createLocalizer(this.#host.i18n);
    const { value, minLength, maxLength } = element;

    if (element.error !== '') {
      return { flags: { customError: true }, message: element.error, shown: true };
    }

    if (this.#customMessage !== '') {
      return { flags: { customError: true }, message: this.#customMessage };
    }

    if (element.required && value === '') {
      return { flags: { valueMissing: true }, message: text('valueMissing', null) };
    }

    if (this.#kind === 'email' && value !== '' && !emailPattern.test(value)) {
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
    const element = this.#element;
    const input = this.#input;
    const validity = this.#validity();
    const text = createLocalizer(this.#host.i18n);

    this.#parts.render({
      label: element.label,
      description: element.description,
      required: element.required,
      message: this.#userInvalid.message(validity),
    });

    if (input.value !== element.value) {
      input.value = element.value;
    }

    input.disabled = element.disabled || this.#host.formDisabled;
    input.readOnly = element.readOnly;
    input.placeholder = element.placeholder;
    input.setAttribute('autocomplete', element.autocomplete);
    setAttribute(input, 'maxlength', Number.isFinite(element.maxLength) ? String(element.maxLength) : null);
    setAttribute(input, 'aria-required', element.required ? 'true' : null);
    setAttribute(input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(input, 'aria-describedby', this.#parts.describedBy());

    if (input instanceof HTMLTextAreaElement) {
      const rows = element.rows ?? DEFAULT_ROWS;
      const maxRows = Math.max(rows, element.maxRows ?? Infinity);

      // As high as its lines (`field-sizing`), from `rows` to `maxRows`.
      input.rows = rows;
      input.style.minHeight = linesHeight(rows);
      input.style.maxHeight = Number.isFinite(maxRows) ? linesHeight(maxRows) : '';
    }

    if (this.#clear !== null) {
      this.#clear.hidden = element.clearable !== true || element.required || input.disabled || element.readOnly
        || element.value === '';
      this.#clear.setAttribute('aria-label', text('clearValue', null));
    }

    if (input instanceof HTMLInputElement && this.#reveal !== null) {
      input.type = this.#revealed ? 'text' : 'password';
      this.#reveal.innerHTML = this.#revealed ? eyeOffIcon : eyeIcon;
      this.#reveal.setAttribute('aria-pressed', String(this.#revealed));
      this.#reveal.setAttribute('aria-label', text('showPassword', null));
      this.#reveal.disabled = input.disabled;
    }
  }

  // The clear button: empties the field like the user's typing would (its events), the focus stays in the input, and
  // Tab passes it by.
  #clearButton(): HTMLButtonElement {
    const button = document.createElement('button');

    button.className = 'clear-button';
    button.type = 'button';
    button.tabIndex = -1;
    button.innerHTML = clearIcon;
    button.addEventListener('pointerdown', (event) => event.preventDefault());

    button.addEventListener('click', () => {
      this.#element.value = '';
      this.#userInvalid.edit();
      this.#host.requestUpdate();
      this.#element.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.#element.dispatchEvent(new Event('change', { bubbles: true }));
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
      this.#host.requestUpdate();
    });

    return button;
  }
}

// The height of a textarea of `count` lines: the lines, the padding and the border of `.input`.
function linesHeight(count: number): string {
  return `calc(${count}lh + 0.75em + 2px)`;
}
