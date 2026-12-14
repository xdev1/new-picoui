import { CheckboxBase } from '../shared/checkbox-base.js';

export { CheckboxElement };

/**
 * A checkbox: the box with its label beside it, a description below the label, and the message.
 *
 * Like an `<input type="checkbox">`: `checked` (the property; the attribute `checked` is `defaultChecked`), `value`
 * (`on` by default: what a checked box submits under `name`; nothing when not checked), `required` (it must be
 * checked), `disabled`. Form-associated; the message after the user-invalid rule, like the other fields.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-checkbox', CheckboxElement);
 * ```
 *
 * Events: `input` and `change` when the user checks or unchecks it.
 */
class CheckboxElement extends CheckboxBase {
  constructor() {
    super('checkbox');
  }
}
