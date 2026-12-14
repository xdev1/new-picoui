import { readMaxRows, readRows, TextFieldBase } from '../shared/text-field-base.js';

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
class TextareaFieldElement extends TextFieldBase {
  constructor() {
    super('textarea');
  }

  /** The least number of lines: `2` by default; a whole number of at least 1. The attribute `rows`. */
  get rows(): number {
    return readRows(this);
  }

  set rows(value: number) {
    if (!(Number.isInteger(value) && value >= 1)) {
      throw new RangeError(`Invalid rows: ${String(value)} (a whole number of at least 1)`);
    }

    this.setAttribute('rows', String(value));
  }

  /**
   * The most lines before it scrolls: `Infinity` (none) by default; a whole number of at least 1 (below `rows`:
   * `rows`). The attribute `max-rows`.
   */
  get maxRows(): number {
    return readMaxRows(this);
  }

  set maxRows(value: number) {
    if (value === Infinity) {
      this.removeAttribute('max-rows');

      return;
    }

    if (!(Number.isInteger(value) && value >= 1)) {
      throw new RangeError(`Invalid maxRows: ${String(value)} (a whole number of at least 1, or Infinity)`);
    }

    this.setAttribute('max-rows', String(value));
  }
}
