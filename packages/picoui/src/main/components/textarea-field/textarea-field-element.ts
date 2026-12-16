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

export { TextareaFieldElement };

/**
 * A textarea field: the text field (its properties, validity and messages) with several lines. It grows with its
 * text, from `rows` lines up to `maxRows`, then scrolls; Enter starts a new line (no submit).
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-textarea-field', TextareaFieldElement);
 * ```
 *
 * Events: `input` on every change of the value by the user, `change` when the user commits it (leaving the field).
 */
class TextareaFieldElement extends faceComponent({
  description: 'A field of several lines of text that grows with its text. Form-associated.',
  props: {
    ...textFieldProps,
    rows: {
      type: Number,
      default: 2,
      check: (value) => Number.isInteger(value) && value >= 1,
      attr: { reflected: true },
      description: 'The least number of lines; a whole number of at least 1.',
    },
    maxRows: {
      type: Number,
      default: Infinity,
      check: (value) => value === Infinity || (Number.isInteger(value) && value >= 1),
      attr: { reflected: true },
      description: 'The most lines before it scrolls (below `rows`: `rows`); `Infinity`: none.',
    },
  },
  styles: textFieldStyles,
  parts: {
    ...textFieldParts,
  },
  events: textFieldEvents,
}) {
  readonly #field = new TextFieldController(this, 'textarea');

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
