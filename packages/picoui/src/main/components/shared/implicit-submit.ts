export { isSubmitButton, submitImplicitly };

// A button of this package says by this key whether it submits its form (internal: the browser does not take a custom
// element as a submit button, so its form's elements do not tell).
const isSubmitButton = Symbol('isSubmitButton');

type MaybeSubmitButton = Element & { [isSubmitButton]?: boolean };

/**
 * Enter in a field of `form`, like in an `<input>`: a click on the form's default button (its first submit button,
 * a native one or this package's), which submits it with that button's name and value (a disabled one: nothing);
 * without one, the form is submitted by itself.
 */
function submitImplicitly(form: HTMLFormElement | null): void {
  if (form === null) {
    return;
  }

  const button = [...form.elements].find(submitsForm);

  if (button === undefined) {
    form.requestSubmit();
  } else {
    (button as HTMLElement).click();
  }
}

function submitsForm(element: MaybeSubmitButton): boolean {
  if (element instanceof HTMLButtonElement || element instanceof HTMLInputElement) {
    return element.type === 'submit' || element.type === 'image';
  }

  return element[isSubmitButton] === true;
}
