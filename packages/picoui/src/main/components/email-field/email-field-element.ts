import type * as api from '../../api/elements/email-field/email-field-element.js';
import { faceComponent } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { syncLabels } from '../shared/form-layout-channel.js';
import type { SelectionDirection } from '../shared/text-field-controller.js';
import { TextFieldController, textFieldEvents, textFieldProps } from '../shared/text-field-controller.js';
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
  props: {
    ...textFieldProps,
    value: {
      ...textFieldProps.value,
      normalize: (value) => value.trim(),
    },
  },
  styles: textFieldStyles,
  events: textFieldEvents,
}) implements api.EmailFieldElement {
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

  /** Where the selected text starts (the caret without a selection), like an `<input>`'s. */
  get selectionStart(): number | null {
    return this.#field.selectionStart;
  }

  set selectionStart(value: number | null) {
    this.#field.selectionStart = value;
  }

  /** Where the selected text ends, like an `<input>`'s. */
  get selectionEnd(): number | null {
    return this.#field.selectionEnd;
  }

  set selectionEnd(value: number | null) {
    this.#field.selectionEnd = value;
  }

  /** The direction the text was selected in, like an `<input>`'s. */
  get selectionDirection(): SelectionDirection {
    return this.#field.selectionDirection;
  }

  set selectionDirection(value: SelectionDirection) {
    this.#field.selectionDirection = value;
  }

  /** Selects the whole text, like an `<input>`'s. */
  select(): void {
    this.#field.select();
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
