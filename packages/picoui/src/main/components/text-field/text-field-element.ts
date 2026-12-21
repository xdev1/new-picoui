import type * as api from '../../api/elements/text-field/text-field-element.js';
import { faceComponent } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { syncLabels } from '../shared/form-layout-channel.js';
import type { SelectionDirection } from '../shared/text-field-controller.js';
import { TextFieldController, textFieldEvents, textFieldProps } from '../shared/text-field-controller.js';
import { textFieldStyles } from '../shared/text-field-styles.js';

export { TextFieldElement };

/**
 * A text field: a label, a description, the input and its message, in the theme's look (the design language's by
 * default). Form-associated: its value is submitted under its `name`, a form's reset and `disabled` fieldsets reach it,
 * and its validity (`required`, `minLength`, `maxLength`, `setCustomValidity()`) stops an invalid form's submit.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-text-field', TextFieldElement);
 * ```
 *
 * Its message shows like the browser's `:user-invalid`: not while untouched; the field is marked invalid as soon as
 * a change makes it so, and its message shows when it loses the focus (or on a submit), then follows the value.
 *
 * `clearable`: a clear button at the input's end while it has a value. The slot `start`: something before the text,
 * inside the frame (e.g. a select of how the text matches, a currency).
 *
 * Events: `input` on every change of the value by the user, `change` when the user commits it (like an `<input>`).
 *
 * @slot start - Before the text, inside the input's frame.
 */
class TextFieldElement extends faceComponent({
  props: {
    ...textFieldProps,
    clearable: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
  styles: textFieldStyles,
  events: textFieldEvents,
}) implements api.TextFieldElement {
  readonly #field = new TextFieldController(this, 'text');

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
