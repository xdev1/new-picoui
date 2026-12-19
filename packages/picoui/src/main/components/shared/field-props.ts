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
  },
  label: {
    type: String,
    default: '',
    attr: { reflected: true },
  },
  description: {
    type: String,
    default: '',
    attr: { reflected: true },
  },
  error: {
    type: String,
    default: '',
    attr: { reflected: true },
  },
  required: {
    type: Boolean,
    default: false,
    attr: { reflected: true },
  },
  disabled: {
    type: Boolean,
    default: false,
    attr: { reflected: true },
  },
});

/** The text in an empty field. */
const placeholderProp: PropDefinitions<{ placeholder: string }>['placeholder'] = constant({
  type: String,
  default: '',
  attr: { reflected: true },
});

/** A field that is shown and submitted, but not changeable. */
const readOnlyProp: PropDefinitions<{ readOnly: boolean }>['readOnly'] = constant({
  type: Boolean,
  default: false,
  attr: { name: 'readonly', reflected: true },
});
