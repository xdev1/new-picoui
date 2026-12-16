import type { FieldOption, OptionsOrientation } from '../../index.js';
import type { EventDefinitions, FaceComponent, FaceHost, PropDefinitions, ReactiveController } from './component.js';
import { createHost } from './component.js';
import type { FieldValidity } from './field-parts.js';
import { FieldParts, setAttribute, takeFocus, UserInvalid } from './field-parts.js';
import type { FieldValues } from './field-props.js';
import { fieldProps } from './field-props.js';
import type { LabelsPlacement } from './form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels } from './form-layout-channel.js';
import { createLocalizer } from './texts.js';
import { constant } from './utils.js';

export type { OptionGroupValues };
export { OptionGroupController, optionGroupEvents, optionGroupParts, optionGroupProps };

type GroupKind = 'checkbox' | 'radio';

/** The props of the checkbox group and the radio group. */
type OptionGroupValues = FieldValues & {
  options: readonly FieldOption[];
  orientation: OptionsOrientation;
};

// A group as its controller sees it: the checkbox group's `values` or the radio group's `value`, the radio group's
// `appearance`.
type OptionGroupElementType = FaceComponent & OptionGroupValues & {
  values?: readonly string[];
  value?: string;
  appearance?: string;
};

const ORIENTATIONS = constant<readonly OptionsOrientation[]>(['vertical', 'horizontal']);

/** The props table of the two groups; each adds its value. */
const optionGroupProps: PropDefinitions<OptionGroupValues> = constant({
  ...fieldProps,
  label: {
    ...fieldProps.label,
    description: 'The label above the options, the group\'s name; none when empty.',
  },
  required: {
    ...fieldProps.required,
    description: 'Whether an option must be chosen.',
  },
  options: {
    type: Array,
    default: [] as readonly FieldOption[],
    description:
      'The options, in their order (`description` a second line, `disabled` not choosable). The same options again change nothing.',
  },
  orientation: {
    type: String,
    default: 'vertical' as OptionsOrientation,
    check: (value) => ORIENTATIONS.includes(value),
    attr: { reflected: true },
    description: 'How the options are laid out: a column, or a row that wraps.',
  },
});

/** The parts of the two groups. */
const optionGroupParts: Readonly<Record<string, string>> = constant({
  'label': 'The label.',
  'required-mark': 'The mark of a required group, in the label.',
  'description': 'The note below the label.',
  'options': 'The options\' list (`data-appearance`: `default` or `segmented`).',
  'option': 'An option: its box (or circle) and its texts.',
  'error': 'The message of its first error.',
});

/** The events of the two groups. */
const optionGroupEvents: EventDefinitions<{ input: Event; change: Event }> = constant({
  input: {
    type: Event,
    description: 'The user chose an option, or took one back.',
  },
  change: {
    type: Event,
    description: 'The user chose an option, or took one back.',
  },
});

/**
 * What the checkbox group and the radio group do: a label, a description, the options (each a box or a circle with
 * its label and description), the message. The element keeps it as its `#field`; its value is its own prop
 * (`values`, `value`), read and written here through `values()` and `setValues()`.
 */
class OptionGroupController implements ReactiveController {
  readonly #element: OptionGroupElementType;

  readonly #kind: GroupKind;

  readonly #host: FaceHost;

  readonly #parts: FieldParts;

  readonly #userInvalid: UserInvalid;

  readonly #list: HTMLDivElement;

  // The options the inputs were made for.
  #options: readonly FieldOption[] = [];

  #inputs: HTMLInputElement[] = [];

  // The values the app set last (a form's reset goes back to them), and the user's last ones.
  #appValues: readonly string[] = [];

  #userValues: readonly string[] | undefined;

  #customMessage = '';

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  // While the options' inputs are replaced.
  #rebuilding = false;

  constructor(element: OptionGroupElementType, kind: GroupKind) {
    this.#element = element;
    this.#kind = kind;
    this.#host = createHost(element, undefined, () => this.#validity());
    this.#parts = new FieldParts(() => this.#host.theme.errorPlacement);
    this.#userInvalid = new UserInvalid(() => this.#host.internals.form?.noValidate === true);

    const root = element.shadowRoot!;

    // The label names the group (no control of its own to point to).
    this.#parts.label.removeAttribute('for');
    this.#parts.label.querySelector('span')!.id = 'label-text';
    this.#list = create('div', 'options');
    this.#list.setAttribute('part', 'options');
    this.#list.setAttribute('role', kind === 'radio' ? 'radiogroup' : 'group');
    this.#list.setAttribute('aria-labelledby', 'label-text');
    root.append(this.#parts.label, this.#parts.description, this.#list, this.#parts.error);

    this.#list.addEventListener('change', (event) => {
      event.stopPropagation();
      this.#userValues = this.#inputs.filter((input) => input.checked).map((input) => input.value);
      this.#setValues(this.#userValues);
      this.#userInvalid.edit();
      this.#host.requestUpdate();
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });

    // The focus left the group (not only moved to another of its options).
    root.addEventListener('focusout', (event) => {
      if (this.#rebuilding) {
        return;
      }

      if (!root.contains((event as FocusEvent).relatedTarget as Node | null) && this.#userInvalid.blur()) {
        this.#host.requestUpdate();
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

      const first = this.#inputs.find((input) => !input.disabled);

      if (first !== undefined) {
        takeFocus(first);
      }
    });

    this.#host.addController(this);
  }

  /** The options of the values, in the options' order. */
  get selectedOptions(): readonly FieldOption[] {
    const values = this.#values();

    return this.#element.options.filter((option) => values.includes(option.value));
  }

  hostConnected(): void {
    showLabels(this.#host.internals, labelsOfParent(this.#element));
  }

  hostDisconnected(): void {
    showLabels(this.#host.internals, NO_LAYOUT);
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
    this.#setValues(this.#appValues);
    this.#userInvalid.reset();
    this.#host.requestUpdate();
  }

  /** Its form layout's placement of the label changed. */
  syncLabels(placement: LabelsPlacement): void {
    showLabels(this.#host.internals, placement);
  }

  #values(): readonly string[] {
    const element = this.#element;

    return this.#kind === 'radio'
      ? (element.value === '' || element.value === undefined ? [] : [element.value])
      : (element.values ?? []);
  }

  #setValues(values: readonly string[]): void {
    if (this.#kind === 'radio') {
      this.#element.value = values[0] ?? '';
    } else {
      this.#element.values = values;
    }
  }

  // Values that are not the user's were set by the app: a reset goes back to them.
  #noteAppValues(): void {
    const values = this.#values();

    if (!sameValues(values, this.#userValues ?? []) || this.#userValues === undefined) {
      this.#appValues = values;
      this.#userValues = undefined;
    }
  }

  // The options' inputs again, for other options (the same again: the inputs stay, and so does the focus).
  #syncOptions(): void {
    const options = this.#element.options;

    if (sameOptions(this.#options, options)) {
      return;
    }

    this.#options = options;
    this.#inputs = options.map((option) => this.#optionInput(option));

    // Removing the focused input reports a `focusout` at once: no render before the new inputs are in.
    this.#rebuilding = true;
    this.#list.replaceChildren(...this.#inputs.map((input) => input.parentElement!));
    this.#rebuilding = false;
  }

  // An option's box (or circle) in its label, with its texts. The radios share a name inside the shadow root: the
  // browser's own group (one tab stop, the arrow keys).
  #optionInput(option: FieldOption): HTMLInputElement {
    const label = create('label', 'option');
    const input = create('input', this.#kind);
    const text = create('span', 'option-text');
    const optionLabel = create('span', 'option-label');

    label.setAttribute('part', 'option');
    input.type = this.#kind;
    input.name = 'group';
    input.value = option.value;
    optionLabel.textContent = option.label;
    text.append(optionLabel);

    if (option.description !== undefined && option.description !== '') {
      const description = create('span', 'option-description');

      description.textContent = option.description;
      text.append(description);
    }

    label.append(input, text);

    return input;
  }

  #isDisabled(): boolean {
    return this.#element.disabled || this.#host.formDisabled;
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

    if (element.required && this.#values().length === 0) {
      return {
        flags: { valueMissing: true },
        message: createLocalizer(this.#host.i18n)('valueMissingOption', null),
      };
    }

    return undefined;
  }

  #render(): void {
    const element = this.#element;
    const validity = this.#validity();
    const disabled = this.#isDisabled();
    const values = this.#values();

    this.#noteAppValues();
    this.#syncOptions();

    this.#parts.render({
      label: element.label,
      description: element.description,
      required: element.required,
      message: this.#userInvalid.message(validity),
    });

    for (const [index, input] of this.#inputs.entries()) {
      input.checked = values.includes(input.value);
      input.disabled = disabled || this.#options[index]?.disabled === true;
    }

    this.#list.dataset['orientation'] = element.orientation;
    // The radio group's `appearance` (its own property); the checkbox group has none.
    this.#list.dataset['appearance'] = element.appearance === 'segmented' ? 'segmented' : 'default';
    setAttribute(this.#list, 'aria-required', element.required ? 'true' : null);
    setAttribute(this.#list, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(this.#list, 'aria-describedby', this.#parts.describedBy());

    for (const input of this.#inputs) {
      setAttribute(input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    }
  }
}

function sameValues(before: readonly string[], after: readonly string[]): boolean {
  return before.length === after.length && before.every((value, index) => value === after[index]);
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

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);

  if (className !== '') {
    result.className = className;
  }

  return result;
}
