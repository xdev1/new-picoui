import type { FieldOption, I18nAdapter } from '../../index.js';
import { choiceFieldStyleSheet, popupThemeOf } from './choice-field-styles.js';
import { comboPopup } from './combo/combo-popup.js';
import { createCombo } from './combo/create-combo.js';
import type { Combo, ComboItems, ComboRender, ComboState } from './combo/types.js';
import type { FieldValidity } from './field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from './field-parts.js';
import type { LabelsPlacement } from './form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels, syncLabels } from './form-layout-channel.js';
import { createLocalizer } from './texts.js';
import { UiConfigLink } from './ui-config.js';
import { askUiConfig } from './ui-context.js';

export type { ChoiceKind };
export { CHOICE, ChoiceFieldBase };

/** The three kinds: what the input does (a select: read-only) and whether there is a chevron. */
type ChoiceKind = 'select' | 'combo' | 'autocomplete';

/** The base's internal channel to its subclasses: a symbol the package's entries do not export. */
const CHOICE = Symbol('choiceField');

const OBSERVED_ATTRIBUTES = [
  'error',
  'label',
  'description',
  'placeholder',
  'required',
  'disabled',
  'multiple',
  'name',
  'max-chips',
  'value',
];

const CHEVRON_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6l6 -6"/></svg>';

const CLEAR_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>';

/**
 * What the select, combo and autocomplete fields share: the label, the description, the frame with the chips, the
 * input and the buttons, the message; the values, the form, the validity; the combo and its popup (`../combo/`). Internal: the
 * entries export only the three fields. They give it their items through `[CHOICE]`.
 */
abstract class ChoiceFieldBase extends HTMLElement {
  static readonly formAssociated = true;

  static readonly observedAttributes = OBSERVED_ATTRIBUTES;

  readonly #internals: ElementInternals;

  readonly #link: UiConfigLink;

  readonly #kind: ChoiceKind;

  readonly #parts = new FieldParts();

  readonly #userInvalid = new UserInvalid(() => this.#internals.form?.noValidate === true);

  readonly #frame: HTMLDivElement;

  readonly #chips: HTMLSpanElement;

  readonly #input: HTMLInputElement;

  // The input's text again, out of sight: it gives a field that is as wide as its value (a subtle select) its width.
  readonly #sizer: HTMLSpanElement;

  readonly #clear: HTMLButtonElement;

  readonly #popup: HTMLDivElement;

  #renderPopup: ComboRender<FieldOption>;

  #items: ComboItems<FieldOption> = [];

  #minQueryLength = 0;

  #values: readonly string[] = [];

  // The values the app set last: a form's reset goes back to them.
  #defaultValues: readonly string[] = [];

  // The labels of values the field has seen (picked, or set with their options): an autocomplete's options come and go.
  readonly #known = new Map<string, FieldOption>();

  #combo: Combo<FieldOption> | undefined;

  #customMessage = '';

  #formDisabled = false;

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  /** The subclasses' channel: their items and their least query length. */
  readonly [CHOICE] = {
    setItems: (items: ComboItems<FieldOption>) => {
      this.#items = items;
      this.#combo?.update({ items });
      this.#syncSelected();
    },
    setMinQueryLength: (length: number) => {
      this.#minQueryLength = length;
      this.#combo?.update({ minQueryLength: length });
    },
    setSelectedOptions: (options: readonly FieldOption[]) => {
      for (const option of options) {
        this.#known.set(option.value, option);
      }

      this.values = options.map((option) => option.value);
    },
  };

  constructor(kind: ChoiceKind) {
    super();

    this.#link = new UiConfigLink({ config: () => this.#configure(), texts: () => this.#retranslate() });

    const theme = this.#link.theme;

    this.#kind = kind;
    this.#internals = this.attachInternals();

    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });

    root.adoptedStyleSheets = [choiceFieldStyleSheet(theme)];

    this.#frame = element('div', 'frame');
    this.#chips = element('span', 'chips');
    this.#input = element('input', 'input');
    this.#input.id = 'control';
    this.#clear = iconButton(CLEAR_ICON);
    this.#popup = element('div', 'popup');
    this.#frame.setAttribute('part', 'frame');
    this.#input.setAttribute('part', 'input');
    // The values and the input wrap onto more lines; the buttons stay at the end of the first one.
    const values = element('div', 'values');

    const inputBox = element('span', 'input-box');

    this.#sizer = element('span', 'sizer');
    this.#sizer.setAttribute('aria-hidden', 'true');
    inputBox.append(this.#sizer, this.#input);
    values.append(this.#chips, inputBox);
    this.#frame.append(values, this.#clear);

    if (kind !== 'autocomplete') {
      const chevron = iconButton(CHEVRON_ICON);

      chevron.setAttribute('aria-hidden', 'true');
      chevron.setAttribute('part', 'chevron');
      chevron.addEventListener('click', () => this.#combo?.toggle());
      this.#frame.append(chevron);
    }

    root.append(this.#parts.label, this.#parts.description, this.#frame, this.#parts.error, this.#popup);

    this.#renderPopup = this.#createPopup();

    // The typed text is the combo's, not the field's value: its events stay inside (the field fires its own).
    for (const type of ['input', 'change']) {
      this.#input.addEventListener(type, (event) => event.stopPropagation());
    }

    this.#input.addEventListener('blur', () => {
      if (this.#userInvalid.blur()) {
        this.#render();
      }
    });

    this.#clear.addEventListener('click', () => {
      this.#combo?.setSelected([]);
      this.#userChange([]);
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

  /**
   * The first value, `''` for none. Setting it sets `values` (`''`: none). The attribute `value` sets it too (for a
   * page that writes its field as markup); the property is not written back to it.
   */
  get value(): string {
    return this.#values[0] ?? '';
  }

  set value(value: string) {
    this.values = value === '' ? [] : [String(value)];
  }

  /** The values, in the order picked (one at most without `multiple`). Setting them is no change by the user. */
  get values(): readonly string[] {
    return this.#values;
  }

  set values(values: readonly string[]) {
    this.#values = values.map(String);
    this.#defaultValues = this.#values;
    this.#syncSelected();
    this.#render();
  }

  /** The options of the values, in their order; a value without a known option has itself as its label. */
  get selectedOptions(): readonly FieldOption[] {
    return this.#values.map((value) => this.#optionOf(value));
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

  /** Several values, as chips; a pick toggles an option, and the list stays open. */
  get multiple(): boolean {
    return this.hasAttribute('multiple');
  }

  set multiple(value: boolean) {
    this.toggleAttribute('multiple', Boolean(value));
  }

  /**
   * With `multiple`: how many values show as chips; the rest as one `+N` chip. `0`: the values as text, separated by
   * commas, on one line (cut off with an ellipsis). `Infinity` (the default, no attribute): every value a chip. A
   * negative number throws a `RangeError`; a missing or invalid attribute is the default.
   */
  get maxChips(): number {
    const count = Number.parseInt(this.getAttribute('max-chips') ?? '', 10);

    return count >= 0 ? count : Infinity;
  }

  set maxChips(value: number) {
    const count = Number(value);

    if (!(count >= 0)) {
      throw new RangeError(`The maxChips must not be negative: ${value}`);
    }

    if (count === Infinity) {
      this.removeAttribute('max-chips');
    } else {
      this.setAttribute('max-chips', String(Math.floor(count)));
    }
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

    this.#combo ??= createCombo<FieldOption>({
      inputElement: this.#input,
      popupContainer: this.#popup,
      anchorElement: this.#frame,
      items: this.#items,
      selected: this.selectedOptions,
      getValue: (option) => option.value,
      getLabel: (option) => option.label,
      isDisabled: (option) => option.disabled === true,
      editable: this.#kind !== 'select',
      multiple: this.multiple,
      disabled: this.#isDisabled(),
      minQueryLength: this.#minQueryLength,
      render: (state, combo) => {
        this.#renderPopup(state, combo);
        this.#renderChips(state, combo);
        this.#renderSizer();
      },
      onChange: (selected) => this.#userChange(selected),
    });

    this.#render();
  }

  disconnectedCallback(): void {
    showLabels(this.#internals, NO_LAYOUT);
    this.#link.disconnect();
    this.#combo?.destroy();
    this.#combo = undefined;
  }

  /** Internal: asks the provider again. */
  [askUiConfig](): void {
    this.#link.ask();
  }

  get #i18n(): I18nAdapter | undefined {
    return this.#link.i18n;
  }

  // A provider's new adapter or theme: the look and the popup anew.
  #configure(): void {
    this.shadowRoot!.adoptedStyleSheets = [choiceFieldStyleSheet(this.#link.theme)];
    this.#renderPopup = this.#createPopup();
    this.#combo?.update({});
    this.#render();
  }

  #retranslate(): void {
    this.#combo?.update({});
    this.#render();
  }

  #createPopup(): ComboRender<FieldOption> {
    return comboPopup<FieldOption>({ theme: popupThemeOf(this.#link.theme), i18n: this.#i18n, renderOption });
  }

  attributeChangedCallback(name: string, _before: string | null, value: string | null): void {
    if (name === 'value') {
      this.value = value ?? '';
    }

    if (name === 'multiple') {
      this.#combo?.update({ multiple: this.multiple });
    }

    // The chips are rendered with the combo's state.
    if (name === 'max-chips') {
      this.#combo?.update({});
    }

    this.#render();
  }

  formResetCallback(): void {
    this.#values = this.#defaultValues;
    this.#userInvalid.reset();
    this.#syncSelected();
    this.#render();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#render();
  }

  #isDisabled(): boolean {
    return this.disabled || this.#formDisabled;
  }

  // The user picked or removed: the field's events, like a `<select>`'s.
  #userChange(selected: readonly FieldOption[]): void {
    for (const option of selected) {
      this.#known.set(option.value, option);
    }

    this.#values = selected.map((option) => option.value);
    this.#userInvalid.edit();
    this.#render();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // The combo's picks follow the values set from outside (and new options' labels).
  #syncSelected(): void {
    this.#combo?.setSelected(this.selectedOptions);
  }

  #optionOf(value: string): FieldOption {
    const items = this.#items;
    const listed = Array.isArray(items)
      ? (items as readonly FieldOption[]).find((each) => each.value === value)
      : undefined;

    return listed ?? this.#known.get(value) ?? { value, label: value };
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
      return { flags: { valueMissing: true }, message: createLocalizer(this.#i18n)('valueMissing', null) };
    }

    return undefined;
  }

  // The chips of the values (multiple only), at most `maxChips`, then `+N`; with `0` the values as text.
  #renderChips(state: ComboState<FieldOption>, combo: Combo<FieldOption>): void {
    const text = createLocalizer(this.#i18n);
    const selected = state.multiple ? state.selected : [];
    const { maxChips } = this;

    if (maxChips === 0 && selected.length > 0) {
      const values = element('span', 'values-text');

      values.setAttribute('part', 'values');
      values.textContent = selected.map((option) => option.label).join(', ');
      this.#chips.replaceChildren(values);
      return;
    }

    const chips = selected.slice(0, maxChips).map((option) => {
      const chip = element('span', 'chip');
      const label = element('span', 'chip-label');
      const remove = iconButton(CLEAR_ICON);

      chip.setAttribute('part', 'chip');
      label.textContent = option.label;
      remove.setAttribute('aria-label', text('chipRemove', { label: option.label }));
      remove.disabled = state.disabled;
      remove.addEventListener('click', () => combo.remove(option));
      chip.append(label, remove);

      return chip;
    });

    const rest = selected.length - chips.length;

    if (rest > 0) {
      const more = element('span', 'chip chip-more');

      more.setAttribute('part', 'chip chip-more');
      const shown = element('span', '');
      const spoken = element('span', 'visually-hidden');

      shown.textContent = `+${rest}`;
      shown.setAttribute('aria-hidden', 'true');
      spoken.textContent = text('chipsMore', { count: rest });
      more.append(shown, spoken);
      chips.push(more);
    }

    this.#chips.replaceChildren(...chips);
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

    this.#combo?.update({ disabled });
    this.#input.placeholder = this.#values.length === 0 ? this.placeholder : '';
    this.#clear.hidden = this.required || disabled || this.#values.length === 0;
    this.#clear.setAttribute('aria-label', createLocalizer(this.#i18n)('clearValue', null));
    this.#frame.toggleAttribute('data-disabled', disabled);
    this.#frame.toggleAttribute('data-invalid', this.#userInvalid.marked(validity));
    setAttribute(this.#input, 'aria-required', this.required ? 'true' : null);
    setAttribute(this.#input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(this.#input, 'aria-describedby', this.#parts.describedBy());
    this.#internals.setFormValue(this.#formValue());
    this.#internals.setValidity(validity?.flags ?? {}, validity?.message, this.#input);
    this.#renderSizer();
  }

  // What the input shows: its text, else its placeholder.
  #renderSizer(): void {
    const shown = this.#input.value === '' ? this.#input.placeholder : this.#input.value;

    if (this.#sizer.textContent !== shown) {
      this.#sizer.textContent = shown;
    }
  }

  // One entry per value under the field's name; a single field's empty value is `''` (like a text field's).
  #formValue(): string | FormData | null {
    if (!this.multiple) {
      return this.value;
    }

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

// An option in the list: its label, and its description as a second line.
function renderOption(option: FieldOption): string | Node {
  if (option.description === undefined) {
    return option.label;
  }

  const content = document.createDocumentFragment();
  const label = element('span', 'option-label');
  const description = element('span', 'option-description');

  label.textContent = option.label;
  description.textContent = option.description;
  content.append(label, description);

  return content;
}

// A small button in the frame: a press keeps the focus in the input, and Tab passes it by.
function iconButton(icon: string): HTMLButtonElement {
  const button = element('button', 'icon-button');

  button.type = 'button';
  button.tabIndex = -1;
  button.innerHTML = icon;
  button.addEventListener('pointerdown', (event) => event.preventDefault());

  return button;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);

  result.className = className;

  return result;
}
