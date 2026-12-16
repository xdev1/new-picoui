import type { PropDefinitions } from './component.js';
import { constant } from './utils.js';

export type { FieldValues };
export { fieldProps, placeholderProp, readOnlyProp };

/** The props every field has (not the button). */
type FieldValues = {
  name: string;
  label: string;
  description: string;
  error: string;
  required: boolean;
  disabled: boolean;
};

/** The props table of every field; a field spreads it and adds its own. */
const fieldProps: PropDefinitions<FieldValues> = constant({
  name: {
    type: String,
    default: '',
    attr: { reflected: true },
    description: 'The name of the value in the form\'s data.',
  },
  label: {
    type: String,
    default: '',
    attr: { reflected: true },
    description: 'The label; none when empty.',
  },
  description: {
    type: String,
    default: '',
    attr: { reflected: true },
    description: 'A note below the label; none when empty.',
  },
  error: {
    type: String,
    default: '',
    attr: { reflected: true },
    description:
      'An error of the app\'s form (its schema\'s, the server\'s), shown at once; it keeps the form from being submitted until it is `\'\'`.',
  },
  required: {
    type: Boolean,
    default: false,
    attr: { reflected: true },
    description: 'Whether it must have a value.',
  },
  disabled: {
    type: Boolean,
    default: false,
    attr: { reflected: true },
    description: 'Whether it is off: not changeable, not submitted, not validated.',
  },
});

/** The text in an empty field. */
const placeholderProp: PropDefinitions<{ placeholder: string }>['placeholder'] = constant({
  type: String,
  default: '',
  attr: { reflected: true },
  description: 'The text in the empty field.',
});

/** A field that is shown and submitted, but not changeable. */
const readOnlyProp: PropDefinitions<{ readOnly: boolean }>['readOnly'] = constant({
  type: Boolean,
  default: false,
  attr: { name: 'readonly', reflected: true },
  description: 'Shown and submitted, not changeable, not validated.',
});
