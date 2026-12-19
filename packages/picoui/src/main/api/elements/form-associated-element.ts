export type { FormAssociatedElement };

/** What every form-associated element has, like the browser's form controls. */
declare class FormAssociatedElement extends HTMLElement {
  /** The form it belongs to; `null`: none. */
  readonly form: HTMLFormElement | null;

  /** The `<label>` elements of the page that name it. */
  readonly labels: NodeList;

  /** Its validity, by the flags of a form control. */
  readonly validity: ValidityState;

  /** The message of its first error; `''` while it is valid. */
  readonly validationMessage: string;

  /** Whether it is validated: not while it is disabled. */
  readonly willValidate: boolean;

  /** Whether it is valid; fires `invalid` if not, but shows nothing. */
  checkValidity(): boolean;

  /** Whether it is valid; fires `invalid` if not, and shows its message. */
  reportValidity(): boolean;
}
