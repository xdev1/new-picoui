import type { TextFieldElement } from '../main/index.js';

export { selectNameOnFocus };

// The file name's field: on focus only the name without its extension is selected (`setSelectionRange`), like in a
// file manager, so typing replaces the name and keeps the type. Returns the function that removes the listener.
function selectNameOnFocus(field: TextFieldElement): () => void {
  const select = () => {
    const dot = field.value.lastIndexOf('.');

    field.setSelectionRange(0, dot > 0 ? dot : field.value.length);
  };

  field.addEventListener('focus', select);

  return () => field.removeEventListener('focus', select);
}
