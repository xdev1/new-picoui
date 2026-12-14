import type { SelectFieldVariant } from '../../index.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import { ListChoiceFieldBase } from '../shared/list-choice-field-base.js';
import { constant } from '../shared/utils.js';

export { SelectFieldElement };

const VARIANTS = constant<readonly SelectFieldVariant[]>(['default', 'subtle']);

/**
 * A select: one value of a fixed list (`options`, or its option elements: `FieldOptionElement`), or several with `multiple` (as chips). Typing jumps to an option by
 * its first letters; the input is read-only. A field that is not `required` has a button that clears it. `variant`
 * `subtle`: a quiet control outside a form, without a frame and as wide as its value.
 *
 * Like the text field: a label, a description, the message after the user-invalid rule, form-associated (the values
 * under its `name`, one entry each; a form's reset goes back to the values the app set last). Its list is the combo's (`../combo/`).
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-select-field', SelectFieldElement);
 * ```
 *
 * Events: `input` and `change` on every pick and removal by the user.
 */
class SelectFieldElement extends ListChoiceFieldBase {
  constructor() {
    super('select');
  }

  /**
   * Its look: `default` a form field, `subtle` a quiet control without a frame, as wide as its value. The attribute
   * `variant`, reflected; a missing or invalid attribute is `default`, an invalid property throws a `RangeError`.
   */
  get variant(): SelectFieldVariant {
    return enumAttribute(this.getAttribute('variant'), VARIANTS, 'default');
  }

  set variant(variant: SelectFieldVariant) {
    this.setAttribute('variant', checkedValue(variant, VARIANTS, 'variant'));
  }
}
