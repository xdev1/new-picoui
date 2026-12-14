import { CheckboxBase } from '../shared/checkbox-base.js';

export { SwitchElement };

/**
 * A switch: the checkbox (its properties, validity and messages) drawn as a track with a thumb (`role="switch"`), in
 * the accent color when on; its label beside it, a description below the label, and the message.
 *
 * Like an `<input type="checkbox">`: `checked` (the property; the attribute `checked` is `defaultChecked`), `value`
 * (`on` by default: what it submits under `name` when on; nothing when off), `required` (it must be on), `disabled`.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-switch', SwitchElement);
 * ```
 *
 * Events: `input` and `change` when the user turns it on or off.
 */
class SwitchElement extends CheckboxBase {
  constructor() {
    super('switch');
  }
}
