import { faceComponent } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { syncLabels } from '../shared/form-layout-channel.js';
import {
  TextFieldController,
  textFieldEvents,
  textFieldParts,
  textFieldProps,
} from '../shared/text-field-controller.js';
import { textFieldStyles } from '../shared/text-field-styles.js';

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
class EmailFieldElement extends faceComponent({
  description: 'A field of an email address, with an envelope at its end. Form-associated.',
  props: {
    ...textFieldProps,
    value: {
      ...textFieldProps.value,
      normalize: (value) => value.trim(),
      description:
        'The value, without spaces at its ends. The attribute is the start value, also after a form\'s reset.',
    },
  },
  styles: textFieldStyles,
  parts: {
    ...textFieldParts,
  },
  events: textFieldEvents,
}) {
  readonly #field = new TextFieldController(this, 'email');

  /** The value of a new field and after a form's reset: the attribute `value`. */
  get defaultValue(): string {
    return this.#field.defaultValue;
  }

  set defaultValue(value: string) {
    this.#field.defaultValue = value;
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#field.setCustomValidity(message);
  }

  /** Selects the text from `start` to `end`, like an `<input>`'s (e.g. a file's name without its extension). */
  setSelectionRange(start: number, end: number): void {
    this.#field.setSelectionRange(start, end);
  }

  /** Whether the field is valid; fires `invalid` if not, but shows nothing. */
  override checkValidity(): boolean {
    return this.#field.quietly(() => super.checkValidity());
  }

  override formResetCallback(): void {
    super.formResetCallback();
    this.#field.reset();
  }

  formStateRestoreCallback(state: unknown): void {
    this.#field.restore(state);
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    this.#field.syncLabels(placement);
  }
}
