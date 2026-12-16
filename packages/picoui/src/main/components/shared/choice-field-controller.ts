import type { FieldOption } from '../../index.js';
import { popupThemeOf } from './choice-field-styles.js';
import { comboPopup } from './combo/combo-popup.js';
import { createCombo } from './combo/create-combo.js';
import type { Combo, ComboItems, ComboRender, ComboState } from './combo/types.js';
import type {
  AccessorDefinition,
  EventDefinitions,
  FaceComponent,
  FaceHost,
  PropDefinitions,
  ReactiveController,
} from './component.js';
import { createHost } from './component.js';
import type { FieldValidity } from './field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from './field-parts.js';
import type { FieldValues } from './field-props.js';
import { fieldProps, placeholderProp } from './field-props.js';
import type { LabelsPlacement } from './form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels } from './form-layout-channel.js';
import { childOptions } from './option-channel.js';
import { createLocalizer } from './texts.js';
import { constant } from './utils.js';

export type { ChoiceFieldValues, ChoiceKind };
export {
  ChoiceFieldController,
  choiceFieldAccessors,
  choiceFieldEvents,
  choiceFieldParts,
  choiceFieldProps,
  ListOptions,
  listOptionsAccessor,
};

/** The three kinds: what the input does (a select: read-only) and whether there is a chevron. */
type ChoiceKind = 'select' | 'combo' | 'autocomplete';

/** The props of the three choice fields. */
type ChoiceFieldValues = FieldValues & {
  values: readonly string[];
  placeholder: string;
  multiple: boolean;
  maxChips: number;
};

// A field as its controller sees it: the autocomplete field's `minQueryLength` too.
type ChoiceFieldElementType = FaceComponent & ChoiceFieldValues & { minQueryLength?: number };

const CHEVRON_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6l6 -6"/></svg>';

const CLEAR_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg>';

/** The props table of the three choice fields; a kind adds its own. */
const choiceFieldProps: PropDefinitions<ChoiceFieldValues> = constant({
  ...fieldProps,
  required: {
    ...fieldProps.required,
    description: 'Whether a value is needed; a required field has no clear button.',
  },
  values: {
    type: Array,
    default: [] as readonly string[],
    normalize: (values) => values.map(String),
    description:
      'The values, in the order picked (one at most without `multiple`); `value` is the first. A form\'s reset goes back to the values the app set last.',
  },
  placeholder: {
    ...placeholderProp,
    description: 'Shown while there is no value.',
  },
  multiple: {
    type: Boolean,
    default: false,
    attr: { reflected: true },
    description: 'Several values, as chips; a pick toggles an option, and the list stays open.',
  },
  maxChips: {
    type: Number,
    default: Infinity,
    check: (value) => value >= 0,
    normalize: (value) => Math.floor(value),
    attr: { reflected: true },
    description:
      'With `multiple`: how many values show as chips, the rest as one `+N` chip; `0`: the values as text on one line. `Infinity`: every value a chip.',
  },
});

/** The members the three fields define themselves, for their reference; the select and the combo field add `options`. */
const choiceFieldAccessors: Readonly<Record<string, AccessorDefinition>> = constant({
  value: {
    type: String,
    attribute: 'value',
    description:
      'The first value, `\'\'` for none; setting it sets `values`. The attribute sets it too (a field written as markup); not written back.',
  },
  selectedOptions: {
    type: Array,
    description: 'The options of the values, in their order; a value without a known option has itself as its label.',
  },
});

/** The select and the combo field's `options`. */
const listOptionsAccessor: AccessorDefinition = constant({
  type: Array,
  description:
    'The options to pick from, in their order. Set by the app, they replace the field\'s option elements for good; else they are those of its option elements.',
});

/** The parts of the three choice fields. */
const choiceFieldParts: Readonly<Record<string, string>> = constant({
  'label': 'The label.',
  'required-mark': 'The mark of a required field, in the label.',
  'description': 'The note below the label.',
  'frame': 'The frame around the chips, the input and the buttons.',
  'input': 'The native input.',
  'chip': 'A value\'s chip (with `multiple`); the `+N` chip is also `chip-more`.',
  'chip-more': 'The chip of the values that are not shown.',
  'values': 'The values as text (`maxChips` 0).',
  'chevron': 'The button that opens and closes the list (the select and the combo field).',
  'error': 'The message of its first error.',
});

/** The events of the three choice fields. */
const choiceFieldEvents: EventDefinitions<{ input: Event; change: Event }> = constant({
  input: {
    type: Event,
    description: 'The user picked or removed a value.',
  },
  change: {
    type: Event,
    description: 'The user picked or removed a value.',
  },
});

/**
 * What the select, combo and autocomplete fields do: the label, the description, the frame with the chips, the input
 * and the buttons, the message; the values' validity and labels; the combo and its popup (`../combo/`). The element
 * keeps it as its `#field`, and gives it its items (`setItems`).
 */
class ChoiceFieldController implements ReactiveController {
  readonly #element: ChoiceFieldElementType;

  readonly #kind: ChoiceKind;

  readonly #host: FaceHost;

  readonly #parts: FieldParts;

  readonly #userInvalid: UserInvalid;

  readonly #frame: HTMLDivElement;

  readonly #chips: HTMLSpanElement;

  readonly #input: HTMLInputElement;

  // The input's text again, out of sight: it gives a field that is as wide as its value (a subtle select) its width.
  readonly #sizer: HTMLSpanElement;

  readonly #clear: HTMLButtonElement;

  readonly #popup: HTMLDivElement;

  #renderPopup: ComboRender<FieldOption> | undefined;

  // The provider's theme and adapter the popup was made with: another one makes it anew.
  #popupConfig: readonly unknown[] = [];

  #items: ComboItems<FieldOption> = [];

  // The values the combo was given last, and the values the app set last (a form's reset goes back to them).
  #syncedValues: readonly string[] | undefined;

  #appValues: readonly string[] = [];

  #userValues: readonly string[] | undefined;

  // The labels of values the field has seen (picked, or set with their options): an autocomplete's options come and go.
  readonly #known = new Map<string, FieldOption>();

  #combo: Combo<FieldOption> | undefined;

  #customMessage = '';

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor(element: ChoiceFieldElementType, kind: ChoiceKind) {
    this.#element = element;
    this.#kind = kind;
    this.#host = createHost(element, undefined, () => this.#validity());
    this.#parts = new FieldParts(() => this.#host.theme.errorPlacement);
    this.#userInvalid = new UserInvalid(() => this.#host.internals.form?.noValidate === true);
    this.#frame = create('div', 'frame');
    this.#chips = create('span', 'chips');
    this.#input = create('input', 'input');
    this.#input.id = 'control';
    this.#clear = iconButton(CLEAR_ICON);
    this.#popup = create('div', 'popup');
    this.#frame.setAttribute('part', 'frame');
    this.#input.setAttribute('part', 'input');

    // The values and the input wrap onto more lines; the buttons stay at the end of the first one.
    const values = create('div', 'values');
    const inputBox = create('span', 'input-box');

    this.#sizer = create('span', 'sizer');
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

    // The host made the shadow root for the element's stylesheet.
    element.shadowRoot!.append(
      this.#parts.label,
      this.#parts.description,
      this.#frame,
      this.#parts.error,
      this.#popup,
    );

    // The typed text is the combo's, not the field's value: its events stay inside (the field fires its own).
    for (const type of ['input', 'change']) {
      this.#input.addEventListener(type, (event) => event.stopPropagation());
    }

    this.#input.addEventListener('blur', () => {
      if (this.#userInvalid.blur()) {
        this.#host.requestUpdate();
      }
    });

    this.#clear.addEventListener('click', () => {
      this.#combo?.setSelected([]);
      this.#userChange([]);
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

  /** The options of the values, in their order; a value without a known option has itself as its label. */
  get selectedOptions(): readonly FieldOption[] {
    return this.#element.values.map((value) => this.#optionOf(value));
  }

  /** Sets the values with their labels (an autocomplete's options come and go). */
  set selectedOptions(options: readonly FieldOption[]) {
    for (const option of options) {
      this.#known.set(option.value, option);
    }

    this.#element.values = options.map((option) => option.value);
  }

  /** The kind's items: a list, or a source that loads them. */
  setItems(items: ComboItems<FieldOption>): void {
    this.#items = items;
    this.#combo?.update({ items });
    this.#combo?.setSelected(this.selectedOptions);
    this.#host.requestUpdate();
  }

  hostConnected(): void {
    const element = this.#element;

    showLabels(this.#host.internals, labelsOfParent(element));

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
      multiple: element.multiple,
      disabled: this.#isDisabled(),
      minQueryLength: element.minQueryLength ?? 0,
      render: (state, combo) => {
        this.#popupRender()(state, combo);
        this.#renderChips(state, combo);
        this.#renderSizer();
      },
      onChange: (selected) => this.#userChange(selected),
    });

    this.#syncedValues = element.values;
  }

  hostDisconnected(): void {
    showLabels(this.#host.internals, NO_LAYOUT);
    this.#combo?.destroy();
    this.#combo = undefined;
  }

  hostUpdate(): void {
    this.#render();
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#customMessage = String(message);
    this.#host.requestUpdate();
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

  /** A form's reset (`reset`: the base's): the values the app set last, the message forgotten. */
  reset(reset: () => void): void {
    this.#noteAppValues();
    reset();
    this.#element.values = this.#appValues;
    this.#userInvalid.reset();
    this.#host.requestUpdate();
  }

  /** Its form layout's placement of the label changed. */
  syncLabels(placement: LabelsPlacement): void {
    showLabels(this.#host.internals, placement);
  }

  // The popup's render, made anew for another theme or adapter of the provider.
  #popupRender(): ComboRender<FieldOption> {
    const config = [this.#host.theme, this.#host.i18n];

    if (this.#renderPopup === undefined || config.some((each, index) => each !== this.#popupConfig[index])) {
      this.#popupConfig = config;
      this.#renderPopup = comboPopup<FieldOption>({
        theme: popupThemeOf(this.#host.theme),
        i18n: this.#host.i18n,
        renderOption,
      });
    }

    return this.#renderPopup;
  }

  // Values that are not the user's were set by the app: a reset goes back to them.
  #noteAppValues(): void {
    const values = this.#element.values;

    if (this.#userValues === undefined || !sameValues(values, this.#userValues)) {
      this.#appValues = values;
      this.#userValues = undefined;
    }
  }

  #isDisabled(): boolean {
    return this.#element.disabled || this.#host.formDisabled;
  }

  // The user picked or removed: the field's events, like a `<select>`'s.
  #userChange(selected: readonly FieldOption[]): void {
    for (const option of selected) {
      this.#known.set(option.value, option);
    }

    this.#noteAppValues();
    this.#userValues = selected.map((option) => option.value);
    this.#element.values = this.#userValues;
    this.#syncedValues = this.#element.values;
    this.#userInvalid.edit();
    this.#host.requestUpdate();
    this.#element.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.#element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #optionOf(value: string): FieldOption {
    const items = this.#items;
    const listed = Array.isArray(items)
      ? (items as readonly FieldOption[]).find((each) => each.value === value)
      : undefined;

    return listed ?? this.#known.get(value) ?? { value, label: value };
  }

  #validity(): FieldValidity | undefined {
    const element = this.#element;

    if (this.#isDisabled()) {
      return undefined;
    }

    if (element.error !== '') {
      return { flags: { customError: true }, message: element.error, shown: true };
    }

    if (this.#customMessage !== '') {
      return { flags: { customError: true }, message: this.#customMessage };
    }

    if (element.required && element.values.length === 0) {
      return { flags: { valueMissing: true }, message: createLocalizer(this.#host.i18n)('valueMissing', null) };
    }

    return undefined;
  }

  // The chips of the values (multiple only), at most `maxChips`, then `+N`; with `0` the values as text.
  #renderChips(state: ComboState<FieldOption>, combo: Combo<FieldOption>): void {
    const text = createLocalizer(this.#host.i18n);
    const selected = state.multiple ? state.selected : [];
    const { maxChips } = this.#element;

    if (maxChips === 0 && selected.length > 0) {
      const values = create('span', 'values-text');

      values.setAttribute('part', 'values');
      values.textContent = selected.map((option) => option.label).join(', ');
      this.#chips.replaceChildren(values);
      return;
    }

    const chips = selected.slice(0, maxChips).map((option) => {
      const chip = create('span', 'chip');
      const label = create('span', 'chip-label');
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
      const more = create('span', 'chip chip-more');

      more.setAttribute('part', 'chip chip-more');
      const shown = create('span', '');
      const spoken = create('span', 'visually-hidden');

      shown.textContent = `+${rest}`;
      shown.setAttribute('aria-hidden', 'true');
      spoken.textContent = text('chipsMore', { count: rest });
      more.append(shown, spoken);
      chips.push(more);
    }

    this.#chips.replaceChildren(...chips);
  }

  #render(): void {
    const element = this.#element;
    const validity = this.#validity();
    const disabled = this.#isDisabled();

    this.#noteAppValues();

    this.#parts.render({
      label: element.label,
      description: element.description,
      required: element.required,
      message: this.#userInvalid.message(validity),
    });

    // The settings, and the picks of values set from outside; an empty update renders the popup and the chips again
    // (another theme, language or `maxChips`).
    this.#combo?.update({ disabled, multiple: element.multiple, minQueryLength: element.minQueryLength ?? 0 });

    if (this.#combo !== undefined && element.values !== this.#syncedValues) {
      this.#syncedValues = element.values;
      this.#combo.setSelected(this.selectedOptions);
    }

    this.#input.placeholder = element.values.length === 0 ? element.placeholder : '';
    this.#clear.hidden = element.required || disabled || element.values.length === 0;
    this.#clear.setAttribute('aria-label', createLocalizer(this.#host.i18n)('clearValue', null));
    this.#frame.toggleAttribute('data-disabled', disabled);
    this.#frame.toggleAttribute('data-invalid', this.#userInvalid.marked(validity));
    setAttribute(this.#input, 'aria-required', element.required ? 'true' : null);
    setAttribute(this.#input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(this.#input, 'aria-describedby', this.#parts.describedBy());
    this.#renderSizer();
  }

  // What the input shows: its text, else its placeholder.
  #renderSizer(): void {
    const shown = this.#input.value === '' ? this.#input.placeholder : this.#input.value;

    if (this.#sizer.textContent !== shown) {
      this.#sizer.textContent = shown;
    }
  }
}

/**
 * The options of the select and the combo field: the property `options`, or, while that was never set, those of the
 * field's option elements (`FieldOptionElement`, its direct children).
 */
class ListOptions {
  readonly #owner: HTMLElement;

  readonly #field: ChoiceFieldController;

  // The options the app set; `null`: never set, so the option elements count.
  #options: readonly FieldOption[] | null = null;

  constructor(owner: HTMLElement, field: ChoiceFieldController) {
    this.#owner = owner;
    this.#field = field;
  }

  get options(): readonly FieldOption[] {
    return this.#options ?? childOptions(this.#owner);
  }

  set options(options: readonly FieldOption[]) {
    this.#options = options;
    this.#field.setItems(options);
  }

  /** An option element came, went or changed (also when the field is connected). */
  sync(): void {
    if (this.#options === null) {
      this.#field.setItems(childOptions(this.#owner));
    }
  }
}

function sameValues(before: readonly string[], after: readonly string[]): boolean {
  return before.length === after.length && before.every((value, index) => value === after[index]);
}

// An option in the list: its label, and its description as a second line.
function renderOption(option: FieldOption): string | Node {
  if (option.description === undefined) {
    return option.label;
  }

  const content = document.createDocumentFragment();
  const label = create('span', 'option-label');
  const description = create('span', 'option-description');

  label.textContent = option.label;
  description.textContent = option.description;
  content.append(label, description);

  return content;
}

// A small button in the frame: a press keeps the focus in the input, and Tab passes it by.
function iconButton(icon: string): HTMLButtonElement {
  const button = create('button', 'icon-button');

  button.type = 'button';
  button.tabIndex = -1;
  button.innerHTML = icon;
  button.addEventListener('pointerdown', (event) => event.preventDefault());

  return button;
}

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);

  result.className = className;

  return result;
}
