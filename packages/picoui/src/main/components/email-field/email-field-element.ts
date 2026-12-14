import { TextFieldBase } from '../shared/text-field-base.js';

export { EmailFieldElement };

/**
 * An email field: the text field (its properties, validity and messages) with an email input (a phone's keyboard for
 * addresses) and an envelope at its end. Its value has no spaces at its ends; one that is no email address (the HTML
 * standard's rule, the browser's) is `typeMismatch`.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-email-field', EmailFieldElement);
 * ```
 *
 * Events: `input` on every change of the value by the user, `change` when the user commits it.
 */
class EmailFieldElement extends TextFieldBase {
  constructor() {
    super('email');
  }
}
