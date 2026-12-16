import type { FieldOption } from '../../index.js';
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

export { ComboFieldElement };

/**
 * A combo box: one value of a fixed list (`options`, or its option elements: `FieldOptionElement`), narrowed by typing
 * (the label contains the text), or several with `multiple` (as chips). Its list is the combo's (`../shared/combo/`).
 *
 * ```ts
 * customElements.define('app-combo-field', ComboFieldElement);
 * ```
 */
class ComboFieldElement extends faceComponent({
  description:
    'A combo box: one value of a fixed list (`options`, or its option elements), narrowed by typing, or several with `multiple`, as chips. Form-associated.',
  props: choiceFieldProps,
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
  readonly #field = new ChoiceFieldController(this, 'combo');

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
