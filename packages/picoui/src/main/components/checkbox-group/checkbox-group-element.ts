import type { FieldOption } from '../../index.js';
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

export { CheckboxGroupElement };

/**
 * A group of checkboxes: a label, a description, one checkbox per option (`options`), the message. Its value is the
 * checked options' values (`values`, in the options' order), each an entry under `name` in the form; `required`: at
 * least one. Form-associated (a form's reset goes back to the values the app set last); the message after the
 * user-invalid rule, like the other fields.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-checkbox-group', CheckboxGroupElement);
 * ```
 *
 * Events: `input` and `change` when the user checks or unchecks an option.
 */
class CheckboxGroupElement extends faceComponent({
  description: 'A group of checkboxes, one per option. Form-associated.',
  props: {
    ...optionGroupProps,
    values: {
      type: Array,
      default: [] as readonly string[],
      normalize: (values) => [...new Set(values.map(String))],
      description: 'The values of the checked options, each an entry under `name` in the form; `[]` for none.',
    },
  },
  styles: checkFieldStyles,
  parts: optionGroupParts,
  events: optionGroupEvents,
}) {
  readonly #field = new OptionGroupController(this, 'checkbox');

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
