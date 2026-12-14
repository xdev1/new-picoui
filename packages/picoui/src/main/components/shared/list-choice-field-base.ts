import type { FieldOption } from '../../index.js';
import { CHOICE, ChoiceFieldBase } from './choice-field-base.js';
import { childOptions, syncOptions } from './option-channel.js';

export { ListChoiceFieldBase };

/**
 * What the select and the combo field share on top of `ChoiceFieldBase`: a fixed list of options, from the property
 * `options` or, while that was never set, from the field's option elements (`FieldOptionElement`, its direct
 * children). Internal.
 */
abstract class ListChoiceFieldBase extends ChoiceFieldBase {
  // The options the app set; `null`: never set, so the option elements count.
  #options: readonly FieldOption[] | null = null;

  /**
   * The options to pick from, in their order. Set by the app, they replace the field's option elements for good;
   * else they are those of its option elements.
   */
  get options(): readonly FieldOption[] {
    return this.#options ?? childOptions(this);
  }

  set options(options: readonly FieldOption[]) {
    this.#options = options;
    this[CHOICE].setItems(options);
  }

  override connectedCallback(): void {
    this[syncOptions]();
    super.connectedCallback();
  }

  /** Internal: an option element of the field came, went or changed. */
  [syncOptions](): void {
    if (this.#options === null) {
      this[CHOICE].setItems(childOptions(this));
    }
  }
}
