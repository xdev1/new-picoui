import { GROUP, OptionGroupBase } from '../shared/option-group-base.js';

export { CheckboxGroupElement };

/**
 * A group of checkboxes: a label, a description, one checkbox per option (`options`), the message. Its value is the
 * checked options' values (`values`, in the options' order), each an entry under `name` in the form; `required`: at
 * least one. Form-associated (a form's reset goes back to the values the app set last); the message after the
 * user-invalid rule, like the other fields.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-checkbox-group', CheckboxGroupElement);
 * ```
 *
 * Events: `input` and `change` when the user checks or unchecks an option.
 */
class CheckboxGroupElement extends OptionGroupBase {
  constructor() {
    super('checkbox');
  }

  /** The values of the checked options; `[]` for none. Setting them is no change by the user. */
  get values(): readonly string[] {
    return this[GROUP].values();
  }

  set values(values: readonly string[]) {
    this[GROUP].setValues(values);
  }
}
