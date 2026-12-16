import type { FieldOption, SelectFieldVariant } from '../../index.js';
import {
  ChoiceFieldController,
  choiceFieldAccessors,
  choiceFieldEvents,
  choiceFieldParts,
  choiceFieldProps,
  ListOptions,
  listOptionsAccessor,
} from '../shared/choice-field-controller.js';
import { choiceFieldStyles } from '../shared/choice-field-styles.js';
import { faceComponent } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { syncLabels } from '../shared/form-layout-channel.js';
import { syncOptions } from '../shared/option-channel.js';
import { constant } from '../shared/utils.js';

const VARIANTS = constant<readonly SelectFieldVariant[]>(['default', 'subtle']);

export { SelectFieldElement };

/**
 * A select: one value of a fixed list (`options`, or its option elements: `FieldOptionElement`), or several with
 * `multiple` (as chips). Typing jumps to an option by its first letters; the input is read-only. A field that is not
 * `required` has a button that clears it. `variant` `subtle`: a quiet control outside a form, without a frame and as
 * wide as its value. Its list is the combo's (`../shared/combo/`).
 *
 * ```ts
 * customElements.define('app-select-field', SelectFieldElement);
 * ```
 */
class SelectFieldElement extends faceComponent({
  description:
    'A select: one value of a fixed list (`options`, or its option elements), or several with `multiple`, as chips. Typing jumps to an option by its first letters. Form-associated.',
  props: {
    ...choiceFieldProps,
    variant: {
      type: String,
      default: 'default' as SelectFieldVariant,
      check: (value) => VARIANTS.includes(value),
      attr: { reflected: true },
      description: 'Its look: `default` a form field, `subtle` a quiet control without a frame, as wide as its value.',
    },
  },
  slots: {
    '': 'Its option elements (`FieldOptionElement`), while `options` was never set.',
  },
  styles: choiceFieldStyles,
  parts: choiceFieldParts,
  events: choiceFieldEvents,
  observedAttributes: ['value'],
  accessors: { ...choiceFieldAccessors, options: listOptionsAccessor },
  delegatesFocus: true,
}) {
  readonly #field = new ChoiceFieldController(this, 'select');

  readonly #options = new ListOptions(this, this.#field);

  /** The first value, `''` for none; setting it sets `values` (`''`: none). */
  get value(): string {
    return this.values[0] ?? '';
  }

  set value(value: string) {
    this.values = value === '' ? [] : [String(value)];
  }

  /**
   * The options to pick from, in their order. Set by the app, they replace the field's option elements for good;
   * else they are those of its option elements.
   */
  get options(): readonly FieldOption[] {
    return this.#options.options;
  }

  set options(options: readonly FieldOption[]) {
    this.#options.options = options;
  }

  /** The options of the values, in their order; a value without a known option has itself as its label. */
  get selectedOptions(): readonly FieldOption[] {
    return this.#field.selectedOptions;
  }

  override connectedCallback(): void {
    this.#options.sync();
    super.connectedCallback();
  }

  /** Internal: an option element of the field came, went or changed. */
  [syncOptions](): void {
    this.#options.sync();
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#field.setCustomValidity(message);
  }

  /** Whether the field is valid; fires `invalid` if not, but shows nothing. */
  override checkValidity(): boolean {
    return this.#field.quietly(() => super.checkValidity());
  }

  /** A form's reset: the values the app set last. */
  override formResetCallback(): void {
    this.#field.reset(() => super.formResetCallback());
  }

  // The attribute `value` sets the value like the property (a field written as markup); not written back.
  override attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    super.attributeChangedCallback(name, oldValue, newValue);

    if (name === 'value' && oldValue !== newValue) {
      this.value = newValue ?? '';
    }
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    this.#field.syncLabels(placement);
  }
}
