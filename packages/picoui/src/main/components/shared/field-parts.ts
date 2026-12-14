export type { FieldValidity };
export { FIELD_PARTS_CSS, FieldParts, setAttribute, takeFocus, UserInvalid };

/**
 * A field's first error: its flags and message; `shown` for the app's `error`, which shows at once (not after the
 * user-invalid rule).
 */
type FieldValidity = { flags: ValidityStateFlags; message: string; shown?: true };

// What every field has around its control: the label, the description, the message. The control's id is `control`:
// the label points to it, its `aria-describedby` to the description and the message (`describedBy()`).
const FIELD_PARTS_CSS = /* css */ `
  /* A block: a field fills its container's width (a form's column, a dialog), like a form's rows; a narrower one
     gets its width from its container (a grid's track, a flex item's size). */
  :host {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    color: var(--param-text-color);
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  .label {
    font-size: var(--param-font-size);
    font-weight: 600;
  }

  .required-mark {
    margin-inline-start: 0.25em;
    color: var(--param-danger-color);
  }

  .description {
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
  }

  .error {
    color: var(--param-danger-color);
    font-size: var(--param-small-font-size);
  }

  /* In a form layout with the labels aside: a subgrid of its two columns, the label in the first (on the control's
     baseline, kept also when empty, so the control stays in the second), the description and the message below the
     control. */
  :host(:state(labels-aside)) {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: baseline;
    /* normal: the layout's column gap (a subgrid's own gap would replace it). */
    gap: 0 normal;
  }

  :host(:state(labels-aside)) .label {
    grid-row: 1;
    grid-column: 1;
    text-align: end;
  }

  :host(:state(labels-aside)) .label[hidden] {
    display: block;
    visibility: hidden;
  }

  :host(:state(labels-start)) .label {
    text-align: start;
  }

  :host(:state(labels-aside)) .description {
    grid-row: 2;
    grid-column: 2;
    margin-top: 0.25rem;
  }

  :host(:state(labels-aside)) .error {
    grid-row: 3;
    grid-column: 2;
    margin-top: 0.25rem;
  }
`;

/** The label, the description and the message of a field, in its shadow root (the parts `label`, `description`, `error`). */
class FieldParts {
  readonly label: HTMLLabelElement;

  readonly description: HTMLDivElement;

  readonly error: HTMLDivElement;

  readonly #labelText: HTMLSpanElement;

  readonly #requiredMark: HTMLSpanElement;

  constructor() {
    this.label = element('label', { class: 'label', part: 'label', for: 'control' });
    this.#labelText = element('span', {});
    this.#requiredMark = element('span', { class: 'required-mark', part: 'required-mark', 'aria-hidden': 'true' });
    this.#requiredMark.textContent = '*';
    this.label.append(this.#labelText, this.#requiredMark);
    this.description = element('div', { class: 'description', part: 'description', id: 'description' });
    this.error = element('div', { class: 'error', part: 'error', id: 'error' });
  }

  /** An empty label, description or message is not shown. */
  render(parts: { label: string; description: string; required: boolean; message: string }): void {
    this.#labelText.textContent = parts.label;
    this.label.hidden = parts.label === '';
    this.#requiredMark.hidden = !parts.required;
    this.description.textContent = parts.description;
    this.description.hidden = parts.description === '';
    this.error.textContent = parts.message;
    this.error.hidden = parts.message === '';
  }

  /** The control's `aria-describedby`: the description and the message, where shown; `null` for none. */
  describedBy(): string | null {
    const ids = [this.description.hidden ? '' : 'description', this.error.hidden ? '' : 'error'].filter(Boolean);

    return ids.length === 0 ? null : ids.join(' ');
  }
}

/**
 * When an invalid field shows as such, like the browser's `:user-invalid`: nothing while untouched; marked invalid
 * as soon as the user changed it; its message after the focus left it changed, or on a submit (`report()`). The app's
 * `error` (`FieldValidity.shown`) shows at once. In a form with `novalidate` (`appValidates`) the app validates: the
 * field's own checks are neither marked nor shown, only the app's `error`; except a bad input (a text that is no
 * number), which no schema knows of: it shows as without `novalidate`.
 */
class UserInvalid {
  readonly #appValidates: () => boolean;

  #edited = false;

  #reported = false;

  /** `appValidates`: whether the field's form has `novalidate` (asked each time, the form may change). */
  constructor(appValidates: () => boolean) {
    this.#appValidates = appValidates;
  }

  /** The user changed the value. */
  edit(): void {
    this.#edited = true;
  }

  /** The focus left the field; whether its message shows now for the first time. */
  blur(): boolean {
    if (!this.#edited || this.#reported) {
      return false;
    }

    this.#reported = true;

    return true;
  }

  /** A submit (or `reportValidity()`): the message shows. */
  report(): void {
    this.#reported = true;
  }

  reset(): void {
    this.#edited = false;
    this.#reported = false;
  }

  /** Marked invalid (`aria-invalid`, the danger border). */
  marked(validity: FieldValidity | undefined): boolean {
    if (validity === undefined) {
      return false;
    }

    return validity.shown === true || (this.#ownShows(validity) && (this.#edited || this.#reported));
  }

  /** The message shown: `''` while it does not show. */
  message(validity: FieldValidity | undefined): string {
    if (validity === undefined) {
      return '';
    }

    return validity.shown === true || (this.#ownShows(validity) && this.#reported) ? validity.message : '';
  }

  // Whether the field's own check shows: always without `novalidate`, with it only a bad input.
  #ownShows(validity: FieldValidity): boolean {
    return !this.#appValidates() || validity.flags.badInput === true;
  }
}

// While one field takes the focus for an invalid form (the first in the tree: the `invalid` events come in its
// order), the others leave it. Reset after the task's synchronous part, so the next submit starts anew.
let focusTaken = false;

/** Focuses the control of the first invalid field of a submit; the later ones leave the focus. */
function takeFocus(control: HTMLElement): void {
  if (focusTaken) {
    return;
  }

  focusTaken = true;
  queueMicrotask(() => {
    focusTaken = false;
  });
  control.focus();
}

// Sets an attribute, or removes it for `null`; only when it changes.
function setAttribute(target: Element, name: string, value: string | null): void {
  if (target.getAttribute(name) === value) {
    return;
  }

  if (value === null) {
    target.removeAttribute(name);
  } else {
    target.setAttribute(name, value);
  }
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string>,
): HTMLElementTagNameMap[K] {
  const result = document.createElement(tag);

  for (const [name, value] of Object.entries(attributes)) {
    result.setAttribute(name, value);
  }

  return result;
}
