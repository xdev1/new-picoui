import type { OptionalValues } from '../../api/common/optional-values.js';
import type { PromptDialogConfig } from '../../api/dialogs/dialog.js';
import { createRegistry } from '../shared/registry.js';
import { TextFieldElement } from '../text-field/text-field-element.js';

export { createPromptField, PROMPT_FIELD_NAME };

// The name of a prompt's field in its form's data.
const PROMPT_FIELD_NAME = 'value';

const textFieldTag = createRegistry('dialogs-text-field', () => class extends TextFieldElement {});

type PromptField = OptionalValues<
  Pick<PromptDialogConfig, 'label' | 'value' | 'placeholder' | 'required' | 'maxLength' | 'selection'>
>;

// The part of a prompt's text that is selected (`PromptDialogConfig.selection`): all of it by default.
function selectionOf(selection: PromptField['selection'], length: number): readonly [number, number] {
  if (selection === undefined) {
    return [0, length];
  }

  const [start, end] = selection;

  if (!(Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end)) {
    throw new RangeError(
      `A prompt's selection is two whole numbers from 0 on, the first at most the second: [${start}, ${end}].`,
    );
  }

  return [Math.min(start, length), Math.min(end, length)];
}

// The text field of a prompt (`DialogMethods.prompt`): the package's, with the focus when the dialog opens and its
// text selected (or the part `selection` says), so typing replaces it.
function createPromptField(
  { label, value, placeholder, required, maxLength, selection }: PromptField,
): TextFieldElement {
  const [start, end] = selectionOf(selection, (value ?? '').length);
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

  // Once, when the dialog gives the field the focus, and after the browser is done with it: a field that gets the
  // focus through its host (`delegatesFocus`) has all of its text selected then.
  field.addEventListener('focusin', () => queueMicrotask(() => field.setSelectionRange(start, end)), { once: true });

  return field;
}
