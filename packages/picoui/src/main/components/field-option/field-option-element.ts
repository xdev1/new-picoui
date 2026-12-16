import type { FieldOption } from '../../index.js';
import { component, createHost } from '../shared/component.js';
import type { OptionsOwner } from '../shared/option-channel.js';
import { readOption, syncOptions } from '../shared/option-channel.js';

export { FieldOptionElement };

/**
 * An option of a select or a combo field, as its direct child: for a page that writes its options as markup, in
 * place of the field's property `options`. Its text is the option's label, `value` what the form gets (without the
 * attribute: the label), `description` a second line in the list, `disabled` an option that cannot be picked. Never
 * shown itself: the field reads it and follows its changes.
 *
 * The app registers it under a tag of its choice (the field finds it by its class, not by its tag):
 * ```ts
 * customElements.define('app-option', FieldOptionElement);
 * ```
 * ```html
 * <app-select-field label="Density" value="normal">
 *   <app-option value="compact">Compact</app-option>
 *   <app-option value="normal" description="The default">Normal</app-option>
 * </app-select-field>
 * ```
 */
class FieldOptionElement extends component({
  description:
    'An option of a select or a combo field, as its direct child: its text is the label. Never shown itself: the field reads it and follows its changes.',
  props: {
    description: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'A second line in the list, dimmed; `\'\'`: none.',
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Whether it cannot be picked; the keyboard skips it.',
    },
  },
  observedAttributes: ['value'],
  accessors: {
    value: {
      type: String,
      attribute: 'value',
      description: 'What the form gets, and the option\'s identity; without the attribute, the label.',
    },
    label: {
      type: String,
      description: 'What the user sees: the element\'s text, without the white space around it.',
    },
  },
  slots: {
    '': 'The label: text only.',
  },
}) {
  readonly #host = createHost(this);

  // Its text is its label: a change of it is a change of the option.
  readonly #observer = new MutationObserver(() => this.#notify());

  // The field it is a child of while connected: told when it leaves, too.
  #owner: Element | null = null;

  constructor() {
    super();

    this.#host.addController({
      hostConnected: () => {
        this.hidden = true;
        this.#owner = this.parentElement;
        this.#observer.observe(this, { childList: true, characterData: true, subtree: true });
        this.#notify();
      },
      hostDisconnected: () => {
        this.#observer.disconnect();
        this.#notify();
        this.#owner = null;
      },
      hostUpdate: () => this.#notify(),
    });
  }

  /** What the form gets, and the option's identity. The attribute `value`; without it, the label. */
  get value(): string {
    return this.getAttribute('value') ?? this.label;
  }

  set value(value: string) {
    this.setAttribute('value', value);
  }

  /** What the user sees: the element's text, without the white space around it. */
  get label(): string {
    return (this.textContent ?? '').trim();
  }

  set label(label: string) {
    this.textContent = label;
  }

  /** Internal: the option as the field takes it. */
  [readOption](): FieldOption {
    const description = this.description;

    return {
      value: this.value,
      label: this.label,
      ...(description === '' ? {} : { description }),
      ...(this.disabled ? { disabled: true } : {}),
    };
  }

  #notify(): void {
    const owner = this.#owner;

    if (owner !== null && syncOptions in owner) {
      (owner as unknown as OptionsOwner)[syncOptions]();
    }
  }
}
