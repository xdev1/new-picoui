import type { OptionalValues } from '../../api/common/optional-values.js';
import type { PromptDialogConfig } from '../../api/dialogs/dialog.js';
import { createRegistry } from '../shared/registry.js';
import { TextFieldElement } from '../text-field/text-field-element.js';

export { createPromptField, PROMPT_FIELD_NAME };

// The name of a prompt's field in its form's data.
const PROMPT_FIELD_NAME = 'value';

const textFieldTag = createRegistry('dialogs-text-field', () => class extends TextFieldElement {});

type PromptField = OptionalValues<
  Pick<PromptDialogConfig, 'label' | 'value' | 'placeholder' | 'required' | 'maxLength'>
>;

// The text field of a prompt (`DialogMethods.prompt`): the package's, with the focus when the dialog opens and its
// text selected, so typing replaces it.
function createPromptField({ label, value, placeholder, required, maxLength }: PromptField): TextFieldElement {
  const field = document.createElement(textFieldTag()) as TextFieldElement;

  field.name = PROMPT_FIELD_NAME;
  field.label = label ?? '';
  field.value = value ?? '';
  field.placeholder = placeholder ?? '';
  field.required = required === true;

  if (maxLength !== undefined) {
    field.maxLength = maxLength;
  }

  field.setAttribute('autofocus', '');
  field.setSelectionRange(0, field.value.length);

  return field;
}
