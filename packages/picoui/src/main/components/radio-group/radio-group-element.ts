import type { FieldOption, RadioGroupAppearance } from '../../index.js';
import { checkFieldStyles } from '../shared/check-field-styles.js';
import { faceComponent } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { syncLabels } from '../shared/form-layout-channel.js';
import {
  OptionGroupController,
  optionGroupEvents,
  optionGroupParts,
  optionGroupProps,
} from '../shared/option-group-controller.js';
import { constant } from '../shared/utils.js';

export { RadioGroupElement };

const APPEARANCES = constant<readonly RadioGroupAppearance[]>(['radios', 'segmented']);

/**
 * A group of radio buttons: a label, a description, one radio button per option (`options`), the message. Its value
 * is the chosen option's (`value`, `''` for none), submitted under `name`; `required`: one must be chosen. The
 * browser's own radio group inside: one tab stop, the arrow keys choose. Form-associated (a form's reset goes back to
 * the value the app set last); the message after the user-invalid rule, like the other fields.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-radio-group', RadioGroupElement);
 * ```
 *
 * `appearance`: `radios` (the default), or `segmented`: the options as the segments of one control (the radios
 * themselves hidden, still the browser's group; the options' descriptions not shown), whatever the `orientation`.
 *
 * Events: `input` and `change` when the user chooses an option.
 */
class RadioGroupElement extends faceComponent({
  description: 'A group of radio buttons, one per option, also as segments. Form-associated.',
  props: {
    ...optionGroupProps,
    value: {
      type: String,
      default: '',
      description: 'The chosen option\'s value; `\'\'` for none.',
    },
    appearance: {
      type: String,
      default: 'radios' as RadioGroupAppearance,
      check: (value) => APPEARANCES.includes(value),
      attr: { reflected: true },
      description:
        'How it looks: radio buttons, or the segments of one control (the options\' descriptions not shown).',
    },
  },
  styles: checkFieldStyles,
  parts: optionGroupParts,
  events: optionGroupEvents,
}) {
  readonly #field = new OptionGroupController(this, 'radio');

  /** The options of the values, in the options' order. */
  get selectedOptions(): readonly FieldOption[] {
    return this.#field.selectedOptions;
  }

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#field.setCustomValidity(message);
  }

  /** Whether the field is valid; fires `invalid` if not, but shows nothing. */
  override checkValidity(): boolean {
    return this.#field.quietly(() => super.checkValidity());
  }

  /** A form's reset: the values the app set last. */
  override formResetCallback(): void {
    this.#field.reset(() => super.formResetCallback());
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    this.#field.syncLabels(placement);
  }
}
