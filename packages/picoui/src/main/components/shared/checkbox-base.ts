import type { I18nAdapter } from '../../index.js';
import { checkFieldStyleSheet } from './check-field-styles.js';
import type { FieldValidity } from './field-parts.js';
import { FieldMessage, setAttribute, takeFocus, UserInvalid } from './field-parts.js';
import type { LabelsPlacement } from './form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels, syncLabels } from './form-layout-channel.js';
import { createLocalizer } from './texts.js';
import { UiConfigLink } from './ui-config.js';

export type { CheckboxKind };
export { CheckboxBase };

// A box to check, or a switch to turn on.
type CheckboxKind = 'checkbox' | 'switch';

const OBSERVED_ATTRIBUTES = [
  'error',
  'checked',
  'label',
  'description',
  'required',
  'disabled',
];

/**
 * The internal base of the checkbox and the switch: a native checkbox input with its label beside it, a description
 * below the label, and the message. Its kind chooses the look (a box, or a track with a thumb: `role="switch"`) and
 * the message of `required`.
 */
class CheckboxBase extends HTMLElement {
  static readonly formAssociated = true;

  static readonly observedAttributes = OBSERVED_ATTRIBUTES;

  readonly #internals: ElementInternals;

  readonly #link: UiConfigLink;

  readonly #userInvalid = new UserInvalid(() => this.#internals.form?.noValidate === true);

  readonly #kind: CheckboxKind;

  readonly #input: HTMLInputElement;

  readonly #labelText: HTMLSpanElement;

  readonly #requiredMark: HTMLSpanElement;

  readonly #description: HTMLSpanElement;

  readonly #error: HTMLDivElement;

  readonly #message: FieldMessage;

  #checked = false;

  #indeterminate = false;

  // Set by the user or the property: then the attribute `checked` no longer changes it (until a reset).
  #dirty = false;

  #customMessage = '';

  #formDisabled = false;

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor(kind: CheckboxKind) {
    super();

    this.#kind = kind;

    this.#link = new UiConfigLink({ config: () => this.#configure(), texts: () => this.#retranslate() });

    const theme = this.#link.theme;
    this.#internals = this.attachInternals();

    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });

    root.adoptedStyleSheets = [checkFieldStyleSheet(theme)];

    const label = element('label', 'option');
    const text = element('span', 'option-text');
    const labelLine = element('span', 'option-label');

    label.setAttribute('part', 'label');
    text.setAttribute('part', 'text');
    this.#input = element('input', kind);
    this.#input.type = 'checkbox';

    if (kind === 'switch') {
      this.#input.setAttribute('role', 'switch');
    }

    this.#input.id = 'control';
    this.#input.setAttribute('part', 'input');
    this.#labelText = element('span', '');
    this.#requiredMark = element('span', 'required-mark');
    this.#requiredMark.textContent = '*';
    this.#requiredMark.setAttribute('aria-hidden', 'true');
    this.#description = element('span', 'option-description');
    this.#description.id = 'description';
    this.#description.setAttribute('part', 'description');
    this.#error = element('div', 'error indented');
    this.#error.id = 'error';
    this.#error.setAttribute('part', 'error');
    this.#message = new FieldMessage(this.#error, () => this.#link.theme.errorPlacement);

    labelLine.append(this.#labelText, this.#requiredMark);
    text.append(labelLine, this.#description);
    label.append(this.#input, text);
    root.append(label, this.#error);

    this.#input.addEventListener('change', () => {
      this.#checked = this.#input.checked;
      this.#indeterminate = false;
      this.#dirty = true;
      this.#userInvalid.edit();
      this.#render();
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });

    this.#input.addEventListener('blur', () => {
      if (this.#userInvalid.blur()) {
        this.#render();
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

  /** Whether it is checked. Setting it is no change by the user. */
  get checked(): boolean {
    return this.#checked;
  }

  set checked(checked: boolean) {
    this.#checked = Boolean(checked);
    this.#dirty = true;
    this.#render();
  }

  /**
   * Neither checked nor not: a dash in the box (e.g. "select all" while some are selected). Only a look: `checked`
   * stays what it is. The user's next change ends it.
   */
  get indeterminate(): boolean {
    return this.#indeterminate;
  }

  set indeterminate(indeterminate: boolean) {
    this.#indeterminate = Boolean(indeterminate);
    this.#render();
  }

  /** Checked at the start and after a form's reset (the attribute `checked`). */
  get defaultChecked(): boolean {
    return this.hasAttribute('checked');
  }

  set defaultChecked(checked: boolean) {
    this.toggleAttribute('checked', Boolean(checked));
  }

  /** What a checked box submits under `name`: `on` by default. */
  get value(): string {
    return this.getAttribute('value') ?? 'on';
  }

  set value(value: string) {
    this.setAttribute('value', value);
    this.#render();
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }

  set name(value: string) {
    this.setAttribute('name', value);
  }

  /** The text beside the box. */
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

  /** A note below the label; none when empty. */
  get description(): string {
    return this.getAttribute('description') ?? '';
  }

  set description(value: string) {
    this.setAttribute('description', value);
  }

  /** It must be checked. */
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
    showLabels(this.#internals, placement, true);
  }

  connectedCallback(): void {
    showLabels(this.#internals, labelsOfParent(this), true);
    this.#link.connect(this);
    this.#render();
  }

  disconnectedCallback(): void {
    showLabels(this.#internals, NO_LAYOUT);
    this.#link.disconnect();
  }

  get #i18n(): I18nAdapter | undefined {
    return this.#link.i18n;
  }

  // A provider's new adapter or theme.
  #configure(): void {
    this.shadowRoot!.adoptedStyleSheets = [checkFieldStyleSheet(this.#link.theme)];
    this.#render();
  }

  #retranslate(): void {
    this.#render();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'checked' && !this.#dirty) {
      this.#checked = this.defaultChecked;
    }

    this.#render();
  }

  formResetCallback(): void {
    this.#checked = this.defaultChecked;
    this.#dirty = false;
    this.#userInvalid.reset();
    this.#render();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#render();
  }

  #isDisabled(): boolean {
    return this.disabled || this.#formDisabled;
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

    if (this.required && !this.#checked) {
      const key = this.#kind === 'switch' ? 'valueMissingSwitch' : 'valueMissingCheckbox';

      return { flags: { valueMissing: true }, message: createLocalizer(this.#i18n)(key, null) };
    }

    return undefined;
  }

  #render(): void {
    const validity = this.#validity();
    const message = this.#userInvalid.message(validity);

    this.#labelText.textContent = this.label;
    this.#requiredMark.hidden = !this.required;
    this.#description.textContent = this.description;
    this.#description.hidden = this.description === '';
    this.#error.textContent = message;
    this.#error.hidden = message === '';
    this.#message.sync();
    this.#input.checked = this.#checked;
    this.#input.indeterminate = this.#indeterminate;
    this.#input.disabled = this.#isDisabled();
    setAttribute(this.#input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(this.#input, 'aria-describedby', describedBy(this.#description, this.#error));
    this.#internals.setFormValue(this.#checked ? this.value : null);
    this.#internals.setValidity(validity?.flags ?? {}, validity?.message, this.#input);
  }
}

// The description and the message, where shown; `null` for none.
function describedBy(...parts: readonly HTMLElement[]): string | null {
  const ids = parts.filter((part) => !part.hidden).map((part) => part.id);

  return ids.length === 0 ? null : ids.join(' ');
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);

  if (className !== '') {
    result.className = className;
  }

  return result;
}
