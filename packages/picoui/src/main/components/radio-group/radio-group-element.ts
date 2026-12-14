import type { RadioGroupAppearance } from '../../index.js';
import { GROUP, OptionGroupBase } from '../shared/option-group-base.js';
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
class RadioGroupElement extends OptionGroupBase {
  constructor() {
    super('radio');
  }

  /** The chosen option's value; `''` for none. Setting it is no change by the user. */
  get value(): string {
    return this[GROUP].values()[0] ?? '';
  }

  set value(value: string) {
    this[GROUP].setValues(value === '' ? [] : [value]);
  }

  /** How it looks: `radios` (the default; also for a missing or invalid attribute) or `segmented`. */
  get appearance(): RadioGroupAppearance {
    const appearance = this.getAttribute('appearance');

    return APPEARANCES.includes(appearance as RadioGroupAppearance) ? appearance as RadioGroupAppearance : 'radios';
  }

  set appearance(appearance: RadioGroupAppearance) {
    if (!APPEARANCES.includes(appearance)) {
      throw new RangeError(`Invalid appearance: ${String(appearance)} (radios or segmented)`);
    }

    this.setAttribute('appearance', appearance);
  }
}
