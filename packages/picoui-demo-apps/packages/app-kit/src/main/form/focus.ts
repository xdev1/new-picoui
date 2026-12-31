import type { TextFieldElement } from 'picoui';

export { focusAfterSwitch, selectNameOnFocus };

/**
 * The focus after the fields and the form took each other's place, as the button that had it is gone: on the form's
 * first field that shows (a closed tab's do not), or on "Edit".
 */
function focusAfterSwitch(element: Element): void {
  // Once picoui's elements have rendered.
  requestAnimationFrame(() => {
    // In a dialog the form is the dialog's.
    const form = element.querySelector('form') ?? element.closest('form');
    const fields = [...(form?.elements ?? [])].filter((each) => element.contains(each));
    // A group of fields is one of the form's elements too, and so is "Save", which may be before them.
    const isField = (each: Element) =>
      each.localName !== 'fieldset' && (each as HTMLButtonElement).type !== 'submit'
      && each.closest('[hidden]') === null;
    const first = fields.find(isField)
      ?? element.querySelector('[data-edit]');

    (first as HTMLElement | null)?.focus();
  });
}

/**
 * A file's name: the first focus selects it without its extension, so typing keeps the type. Returns the function that
 * ends it.
 */
function selectNameOnFocus(input: TextFieldElement): () => void {
  const select = () => {
    const dot = input.value.lastIndexOf('.');

    input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
  };

  input.addEventListener('focus', select, { once: true });

  return () => input.removeEventListener('focus', select);
}
