import type { FieldOption, FieldOptionLoader } from '../../index.js';
import { CHOICE, ChoiceFieldBase } from '../shared/choice-field-base.js';

export { AutocompleteFieldElement };

const DEFAULT_MIN_QUERY_LENGTH = 1;

/**
 * An autocomplete field: one value, or several with `multiple` (as chips), of options loaded while typing (`load`,
 * after a short pause; a newer text aborts the older load). The list says "Loading…", "No matches" or that the load
 * failed. A field that is not `required` has a button that clears it.
 *
 * Its options come and go, so a value set by the app needs its label: set `selectedOptions` (the values with their
 * labels) rather than `values`.
 *
 * Like the select field otherwise (see `SelectFieldElement`).
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-autocomplete-field', AutocompleteFieldElement);
 * ```
 *
 * Events: `input` and `change` on every pick and removal by the user.
 */
class AutocompleteFieldElement extends ChoiceFieldBase {
  #load: FieldOptionLoader | null = null;

  #minQueryLength = DEFAULT_MIN_QUERY_LENGTH;

  constructor() {
    super('autocomplete');
    this[CHOICE].setItems((query, { signal }) => this.#load?.(query, signal) ?? []);
    this[CHOICE].setMinQueryLength(DEFAULT_MIN_QUERY_LENGTH);
  }

  /** Loads the options for the typed text; `null`: no options. */
  get load(): FieldOptionLoader | null {
    return this.#load;
  }

  set load(load: FieldOptionLoader | null) {
    this.#load = load;
  }

  /** The least length of the typed text before options are loaded: `1` by default; `0` loads on opening. */
  get minQueryLength(): number {
    return this.#minQueryLength;
  }

  set minQueryLength(length: number) {
    if (!(length >= 0)) {
      throw new RangeError(`The minQueryLength must not be negative: ${length}`);
    }

    this.#minQueryLength = length;
    this[CHOICE].setMinQueryLength(length);
  }

  /** The options of the values; set them to set values with their labels (a value alone would show as its label). */
  override get selectedOptions(): readonly FieldOption[] {
    return super.selectedOptions;
  }

  override set selectedOptions(options: readonly FieldOption[]) {
    this[CHOICE].setSelectedOptions(options);
  }
}
