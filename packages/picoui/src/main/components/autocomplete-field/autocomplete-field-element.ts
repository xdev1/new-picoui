import type { FieldOption, FieldOptionLoader } from '../../index.js';
import {
  ChoiceFieldController,
  choiceFieldAccessors,
  choiceFieldEvents,
  choiceFieldParts,
  choiceFieldProps,
} from '../shared/choice-field-controller.js';
import { choiceFieldStyles } from '../shared/choice-field-styles.js';
import { faceComponent } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { syncLabels } from '../shared/form-layout-channel.js';

export { AutocompleteFieldElement };

/**
 * An autocomplete: one value, or several with `multiple` (as chips), of options loaded while the user types
 * (`load(query, signal)`). Its list is the combo's (`../shared/combo/`).
 *
 * ```ts
 * customElements.define('app-autocomplete-field', AutocompleteFieldElement);
 * ```
 */
class AutocompleteFieldElement extends faceComponent({
  description:
    'An autocomplete: one value, or several with `multiple`, as chips, of options loaded while the user types. Form-associated.',
  props: {
    ...choiceFieldProps,
    load: {
      type: Function,
      default: null as FieldOptionLoader | null,
      description: 'Loads the options for the typed text (`signal`: aborted by the next query); `null`: no options.',
    },
    minQueryLength: {
      type: Number,
      default: 1,
      check: (value) => value >= 0,
      description: 'The least length of the typed text before options are loaded; `0` loads on opening.',
    },
  },
  styles: choiceFieldStyles,
  parts: choiceFieldParts,
  events: choiceFieldEvents,
  observedAttributes: ['value'],
  accessors: {
    ...choiceFieldAccessors,
    selectedOptions: {
      ...choiceFieldAccessors['selectedOptions']!,
      description:
        'The options of the values; set them to set the values with their labels (a value alone shows as its label).',
    },
  },
  delegatesFocus: true,
}) {
  readonly #field = new ChoiceFieldController(this, 'autocomplete');

  constructor() {
    super();
    this.#field.setItems((query, { signal }) => this.load?.(query, signal) ?? []);
  }

  /** The first value, `''` for none; setting it sets `values` (`''`: none). */
  get value(): string {
    return this.values[0] ?? '';
  }

  set value(value: string) {
    this.values = value === '' ? [] : [String(value)];
  }

  /** The options of the values; set them to set the values with their labels (a value alone shows as its label). */
  get selectedOptions(): readonly FieldOption[] {
    return this.#field.selectedOptions;
  }

  set selectedOptions(options: readonly FieldOption[]) {
    this.#field.selectedOptions = options;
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
