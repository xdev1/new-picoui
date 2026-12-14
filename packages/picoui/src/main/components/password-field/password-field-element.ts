import { TextFieldBase } from '../shared/text-field-base.js';

export { PasswordFieldElement };

/**
 * A password field: the text field (its properties, validity and messages) with a password input, and a button at its
 * end that shows the password or hides it again (pressed: shown; out of the Tab order).
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-password-field', PasswordFieldElement);
 * ```
 *
 * Events: `input` on every change of the value by the user, `change` when the user commits it.
 */
class PasswordFieldElement extends TextFieldBase {
  constructor() {
    super('password');
  }
}
