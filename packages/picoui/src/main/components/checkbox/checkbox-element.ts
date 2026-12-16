import { checkFieldStyles } from '../shared/check-field-styles.js';
import { CheckboxController, checkboxEvents, checkboxParts, checkboxProps } from '../shared/checkbox-controller.js';
import { faceComponent } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { syncLabels } from '../shared/form-layout-channel.js';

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
class CheckboxElement extends faceComponent({
  description: 'A checkbox with its label beside it. Form-associated.',
  props: checkboxProps,
  styles: checkFieldStyles,
  parts: checkboxParts,
  events: checkboxEvents,
}) {
  readonly #field = new CheckboxController(this, 'checkbox');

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
