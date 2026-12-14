import { ListChoiceFieldBase } from '../shared/list-choice-field-base.js';

export { ComboFieldElement };

/**
 * A combo field: one value of a fixed list (`options`, or its option elements: `FieldOptionElement`), or several with `multiple` (as chips), the list narrowed by
 * typing (an option whose label contains the text, in any case). A field that is not `required` has a button that
 * clears it.
 *
 * Like the select field otherwise (see `SelectFieldElement`).
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-combo-field', ComboFieldElement);
 * ```
 *
 * Events: `input` and `change` on every pick and removal by the user.
 */
class ComboFieldElement extends ListChoiceFieldBase {
  constructor() {
    super('combo');
  }
}
