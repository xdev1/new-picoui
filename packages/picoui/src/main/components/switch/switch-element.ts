import { checkFieldStyles } from '../shared/check-field-styles.js';
import { CheckboxController, checkboxEvents, checkboxParts, checkboxProps } from '../shared/checkbox-controller.js';
import { faceComponent } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { syncLabels } from '../shared/form-layout-channel.js';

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
class SwitchElement extends faceComponent({
  description: 'A switch to turn on and off, with its label beside it. Form-associated.',
  props: checkboxProps,
  styles: checkFieldStyles,
  parts: checkboxParts,
  events: checkboxEvents,
}) {
  readonly #field = new CheckboxController(this, 'switch');

  /** Checked at the start and after a form's reset: the attribute `checked`. */
  get defaultChecked(): boolean {
    return this.#field.defaultChecked;
  }

  set defaultChecked(checked: boolean) {
    this.#field.defaultChecked = checked;
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#field.setCustomValidity(message);
  }

  /** Whether the field is valid; fires `invalid` if not, but shows nothing. */
  override checkValidity(): boolean {
    return this.#field.quietly(() => super.checkValidity());
  }

  override formResetCallback(): void {
    super.formResetCallback();
    this.#field.reset();
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    this.#field.syncLabels(placement);
  }
}
