import type { FieldOption, I18nAdapter, OptionsOrientation } from '../../index.js';
import { checkFieldStyleSheet } from './check-field-styles.js';
import type { FieldValidity } from './field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from './field-parts.js';
import type { LabelsPlacement } from './form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels, syncLabels } from './form-layout-channel.js';
import { createLocalizer } from './texts.js';
import { UiConfigLink } from './ui-config.js';
import { askUiConfig } from './ui-context.js';
import { constant } from './utils.js';

export { GROUP, OptionGroupBase };

/** The channel of the two groups to their values (no entry exports it): `values` for checkboxes, `value` for radios. */
const GROUP = Symbol('group');

type GroupKind = 'checkbox' | 'radio';

type GroupChannel = {
  readonly values: () => readonly string[];
  readonly setValues: (values: readonly string[]) => void;
};

const OBSERVED_ATTRIBUTES = [
  'error',
  'name',
  'label',
  'description',
  'required',
  'disabled',
  'orientation',
  'appearance',
];

const ORIENTATIONS = constant<readonly OptionsOrientation[]>(['vertical', 'horizontal']);

/**
 * The internal base of the checkbox group and the radio group: a label, a description, the options (each a box or a
 * circle with its label and description), the message. Its options are the property `options`.
 */
abstract class OptionGroupBase extends HTMLElement {
  static readonly formAssociated = true;

  static readonly observedAttributes = OBSERVED_ATTRIBUTES;

  readonly #internals: ElementInternals;

  readonly #link: UiConfigLink;

  readonly #kind: GroupKind;

  readonly #parts = new FieldParts();

  readonly #userInvalid = new UserInvalid(() => this.#internals.form?.noValidate === true);

  readonly #list: HTMLDivElement;

  #options: readonly FieldOption[] = [];

  #inputs: HTMLInputElement[] = [];

  #values: readonly string[] = [];

  // The values the app set last: a form's reset goes back to them.
  #defaultValues: readonly string[] = [];

  #customMessage = '';

  #formDisabled = false;

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;
  // While the options' inputs are replaced.
  #rebuilding = false;

  readonly [GROUP]: GroupChannel = {
    values: () => this.#values,
    setValues: (values) => {
      const unique = [...new Set(values.map(String))];

      this.#values = this.#kind === 'radio' ? unique.slice(0, 1) : unique;
      this.#defaultValues = this.#values;
      this.#render();
    },
  };

  constructor(kind: GroupKind) {
    super();

    this.#link = new UiConfigLink({ config: () => this.#configure(), texts: () => this.#retranslate() });

    const theme = this.#link.theme;

    this.#kind = kind;
    this.#internals = this.attachInternals();

    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });

    root.adoptedStyleSheets = [checkFieldStyleSheet(theme)];

    // The label names the group (no control of its own to point to).
    this.#parts.label.removeAttribute('for');
    this.#parts.label.querySelector('span')!.id = 'label-text';
    this.#list = element('div', 'options');
    this.#list.setAttribute('part', 'options');
    this.#list.setAttribute('role', kind === 'radio' ? 'radiogroup' : 'group');
    this.#list.setAttribute('aria-labelledby', 'label-text');
    root.append(this.#parts.label, this.#parts.description, this.#list, this.#parts.error);

    this.#list.addEventListener('change', (event) => {
      event.stopPropagation();
      this.#values = this.#inputs.filter((input) => input.checked).map((input) => input.value);
      this.#userInvalid.edit();
      this.#render();
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });

    // The focus left the group (not only moved to another of its options).
    root.addEventListener('focusout', (event) => {
      if (this.#rebuilding) {
        return;
      }

      if (!root.contains((event as FocusEvent).relatedTarget as Node | null) && this.#userInvalid.blur()) {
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

      const first = this.#inputs.find((input) => !input.disabled);

      if (first !== undefined) {
        takeFocus(first);
      }
    });
  }

  /** The options, in their order (`description` a second line, `disabled` not choosable). */
  get options(): readonly FieldOption[] {
    return this.#options;
  }

  set options(options: readonly FieldOption[]) {
    // The same options again (a host that sets them on every render): the inputs stay, and so does the focus.
    if (sameOptions(this.#options, options)) {
      return;
    }

    this.#options = [...options];
    this.#inputs = this.#options.map((option) => this.#optionInput(option));

    // Removing the focused input reports a `focusout` at once: no render before the new inputs are in.
    this.#rebuilding = true;
    this.#list.replaceChildren(...this.#inputs.map((input) => input.parentElement!));
    this.#rebuilding = false;
    this.#render();
  }

  /** The options of the values, in the options' order. */
  get selectedOptions(): readonly FieldOption[] {
    return this.#options.filter((option) => this.#values.includes(option.value));
  }

  /** How the options are laid out: `vertical` (the default; also for a missing or invalid attribute) or `horizontal`. */
  get orientation(): OptionsOrientation {
    const orientation = this.getAttribute('orientation');

    return ORIENTATIONS.includes(orientation as OptionsOrientation) ? orientation as OptionsOrientation : 'vertical';
  }

  set orientation(orientation: OptionsOrientation) {
    if (!ORIENTATIONS.includes(orientation)) {
      throw new RangeError(`Invalid orientation: ${String(orientation)} (vertical or horizontal)`);
    }

    this.setAttribute('orientation', orientation);
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }

  set name(value: string) {
    this.setAttribute('name', value);
  }

  /** The label above the options; none when empty. */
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

  /** A note between the label and the options; none when empty. */
  get description(): string {
    return this.getAttribute('description') ?? '';
  }

  set description(value: string) {
    this.setAttribute('description', value);
  }

  /** An option must be chosen. */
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

  // A provider's new adapter or theme.
  #configure(): void {
    this.shadowRoot!.adoptedStyleSheets = [checkFieldStyleSheet(this.#link.theme)];
    this.#render();
  }

  #retranslate(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  formResetCallback(): void {
    this.#values = this.#defaultValues;
    this.#userInvalid.reset();
    this.#render();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#render();
  }

  // An option's box (or circle) in its label, with its texts. The radios share a name inside the shadow root: the
  // browser's own group (one tab stop, the arrow keys).
  #optionInput(option: FieldOption): HTMLInputElement {
    const label = element('label', 'option');
    const input = element('input', this.#kind);
    const text = element('span', 'option-text');
    const optionLabel = element('span', 'option-label');

    label.setAttribute('part', 'option');
    input.type = this.#kind;
    input.name = 'group';
    input.value = option.value;
    optionLabel.textContent = option.label;
    text.append(optionLabel);

    if (option.description !== undefined && option.description !== '') {
      const description = element('span', 'option-description');

      description.textContent = option.description;
      text.append(description);
    }

    label.append(input, text);

    return input;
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

    if (this.required && this.#values.length === 0) {
      return { flags: { valueMissing: true }, message: createLocalizer(this.#i18n)('valueMissingOption', null) };
    }

    return undefined;
  }

  #render(): void {
    const validity = this.#validity();
    const disabled = this.#isDisabled();

    this.#parts.render({
      label: this.label,
      description: this.description,
      required: this.required,
      message: this.#userInvalid.message(validity),
    });

    for (const [index, input] of this.#inputs.entries()) {
      input.checked = this.#values.includes(input.value);
      input.disabled = disabled || this.#options[index]?.disabled === true;
    }

    this.#list.dataset['orientation'] = this.orientation;
    // The radio group's `appearance` (its own property); the checkbox group has none.
    this.#list.dataset['appearance'] = this.#kind === 'radio' && this.getAttribute('appearance') === 'segmented'
      ? 'segmented'
      : 'default';
    setAttribute(this.#list, 'aria-required', this.required ? 'true' : null);
    setAttribute(this.#list, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(this.#list, 'aria-describedby', this.#parts.describedBy());

    for (const input of this.#inputs) {
      setAttribute(input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    }

    this.#internals.setFormValue(this.#formValue());
    this.#internals.setValidity(validity?.flags ?? {}, validity?.message, this.#inputs[0] ?? this.#list);
  }

  // One entry per value under `name`; none without a name.
  #formValue(): FormData | null {
    if (this.name === '') {
      return null;
    }

    const data = new FormData();

    for (const value of this.#values) {
      data.append(this.name, value);
    }

    return data;
  }
}

function sameOptions(before: readonly FieldOption[], after: readonly FieldOption[]): boolean {
  return before.length === after.length && before.every((option, index) => {
    const other = after[index];

    return other !== undefined
      && option.value === other.value
      && option.label === other.label
      && option.description === other.description
      && option.disabled === other.disabled;
  });
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);

  if (className !== '') {
    result.className = className;
  }

  return result;
}
