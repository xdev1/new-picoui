import type { EventDefinitions, FaceComponent, FaceHost, PropDefinitions, ReactiveController } from './component.js';
import { createHost } from './component.js';
import type { FieldValidity } from './field-parts.js';
import { FieldMessage, setAttribute, takeFocus, UserInvalid } from './field-parts.js';
import type { FieldValues } from './field-props.js';
import { fieldProps } from './field-props.js';
import type { LabelsPlacement } from './form-layout-channel.js';
import { labelsOfParent, NO_LAYOUT, showLabels } from './form-layout-channel.js';
import { createLocalizer } from './texts.js';
import { constant } from './utils.js';

export type { CheckboxKind, CheckboxValues };
export { CheckboxController, checkboxEvents, checkboxParts, checkboxProps };

// A box to check, or a switch to turn on.
type CheckboxKind = 'checkbox' | 'switch';

/** The props of the checkbox and the switch. */
type CheckboxValues = FieldValues & {
  checked: boolean;
  value: string;
  indeterminate: boolean;
};

type CheckboxElementType = FaceComponent & CheckboxValues;

/** The props table of the checkbox and the switch. */
const checkboxProps: PropDefinitions<CheckboxValues> = constant({
  ...fieldProps,
  label: {
    ...fieldProps.label,
    description: 'The text beside the box.',
  },
  required: {
    ...fieldProps.required,
    description: 'Whether it must be checked (on).',
  },
  checked: {
    type: Boolean,
    default: false,
    attr: {},
    description: 'Whether it is checked (on). The attribute is the start value, also after a form\'s reset.',
  },
  value: {
    type: String,
    default: 'on',
    attr: { reflected: true },
    description: 'What it submits under `name` while checked; nothing while not.',
  },
  indeterminate: {
    type: Boolean,
    default: false,
    description:
      'Neither checked nor not: a dash in the box (a "select all" while some are selected). Only a look: `checked` stays; the user\'s next change ends it.',
  },
});

/** The parts of the checkbox and the switch. */
const checkboxParts: Readonly<Record<string, string>> = constant({
  label: 'The label around the box and its text.',
  text: 'The label\'s text and the description (a host that shows only the box hides it).',
  input: 'The native checkbox.',
  description: 'The note below the label.',
  error: 'The message of its first error.',
});

/** The events of the checkbox and the switch. */
const checkboxEvents: EventDefinitions<{ input: Event; change: Event }> = constant({
  input: {
    type: Event,
    description: 'The user checked or unchecked it.',
  },
  change: {
    type: Event,
    description: 'The user checked or unchecked it.',
  },
});

/**
 * What the checkbox and the switch do, by their kind: a native checkbox input with its label beside it, a description
 * below the label, and the message; the kind chooses the look (a box, or a track with a thumb: `role="switch"`) and
 * the message of `required`. The element keeps it as its `#field`.
 */
class CheckboxController implements ReactiveController {
  readonly #element: CheckboxElementType;

  readonly #kind: CheckboxKind;

  readonly #host: FaceHost;

  readonly #userInvalid: UserInvalid;

  readonly #input: HTMLInputElement;

  readonly #labelText: HTMLSpanElement;

  readonly #requiredMark: HTMLSpanElement;

  readonly #description: HTMLSpanElement;

  readonly #error: HTMLDivElement;

  readonly #message: FieldMessage;

  #customMessage = '';

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor(element: CheckboxElementType, kind: CheckboxKind) {
    this.#element = element;
    this.#kind = kind;
    this.#host = createHost(element, undefined, () => this.#validity());
    this.#userInvalid = new UserInvalid(() => this.#host.internals.form?.noValidate === true);

    const label = create('label', 'option');
    const text = create('span', 'option-text');
    const labelLine = create('span', 'option-label');

    label.setAttribute('part', 'label');
    text.setAttribute('part', 'text');
    this.#input = create('input', kind);
    this.#input.type = 'checkbox';

    if (kind === 'switch') {
      this.#input.setAttribute('role', 'switch');
    }

    this.#input.id = 'control';
    this.#input.setAttribute('part', 'input');
    this.#labelText = create('span', '');
    this.#requiredMark = create('span', 'required-mark');
    this.#requiredMark.textContent = '*';
    this.#requiredMark.setAttribute('aria-hidden', 'true');
    this.#description = create('span', 'option-description');
    this.#description.id = 'description';
    this.#description.setAttribute('part', 'description');
    this.#error = create('div', 'error indented');
    this.#error.id = 'error';
    this.#error.setAttribute('part', 'error');
    this.#message = new FieldMessage(this.#error, () => this.#host.theme.errorPlacement);

    labelLine.append(this.#labelText, this.#requiredMark);
    text.append(labelLine, this.#description);
    label.append(this.#input, text);
    // The host made the shadow root for the element's stylesheet.
    element.shadowRoot!.append(label, this.#error);

    // A click that a host cancels (a table whose selection decides the tick) makes the browser put the input back
    // to what it was before the click, after the event and so after what the host set meanwhile: the input shows
    // the property again once the click is over.
    this.#input.addEventListener('click', () => {
      setTimeout(() => {
        this.#input.checked = element.checked;
      });
    });

    this.#input.addEventListener('change', () => {
      element.checked = this.#input.checked;
      element.indeterminate = false;
      this.#userInvalid.edit();
      this.#host.requestUpdate();
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });

    this.#input.addEventListener('blur', () => {
      if (this.#userInvalid.blur()) {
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
      takeFocus(this.#input);
    });

    this.#host.addController(this);
  }

  /** Checked at the start and after a form's reset: the attribute `checked`. */
  get defaultChecked(): boolean {
    return this.#element.hasAttribute('checked');
  }

  set defaultChecked(checked: boolean) {
    this.#element.toggleAttribute('checked', Boolean(checked));
  }

  hostConnected(): void {
    showLabels(this.#host.internals, labelsOfParent(this.#element), true);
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

  /** A form's reset: the message forgotten (the base resets `checked`). */
  reset(): void {
    this.#userInvalid.reset();
    this.#host.requestUpdate();
  }

  /** Its form layout's placement of the label changed. */
  syncLabels(placement: LabelsPlacement): void {
    showLabels(this.#host.internals, placement, true);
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

    if (element.required && !element.checked) {
      const key = this.#kind === 'switch' ? 'valueMissingSwitch' : 'valueMissingCheckbox';

      return { flags: { valueMissing: true }, message: createLocalizer(this.#host.i18n)(key, null) };
    }

    return undefined;
  }

  #render(): void {
    const element = this.#element;
    const validity = this.#validity();
    const message = this.#userInvalid.message(validity);

    this.#labelText.textContent = element.label;
    this.#requiredMark.hidden = !element.required;
    this.#description.textContent = element.description;
    this.#description.hidden = element.description === '';
    this.#error.textContent = message;
    this.#error.hidden = message === '';
    this.#message.sync();
    this.#input.checked = element.checked;
    this.#input.indeterminate = element.indeterminate;
    this.#input.disabled = this.#isDisabled();
    setAttribute(this.#input, 'aria-invalid', this.#userInvalid.marked(validity) ? 'true' : null);
    setAttribute(this.#input, 'aria-describedby', describedBy(this.#description, this.#error));
  }
}

// The description and the message, where shown; `null` for none.
function describedBy(...parts: readonly HTMLElement[]): string | null {
  const ids = parts.filter((part) => !part.hidden).map((part) => part.id);

  return ids.length === 0 ? null : ids.join(' ');
}

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);

  if (className !== '') {
    result.className = className;
  }

  return result;
}
