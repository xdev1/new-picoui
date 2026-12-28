import type { ErrorPlacement } from '../../index.js';
import { focusRevealed } from './reveal.js';

export type { FieldValidity };
export { FieldMessage, FieldParts, fieldPartsCss, setAttribute, takeFocus, touchFieldCss, UserInvalid };

/**
 * A field's first error: its flags and message; `shown` for the app's `error`, which shows at once (not after the
 * user-invalid rule).
 */
type FieldValidity = { flags: ValidityStateFlags; message: string; shown?: true };

// A field with a frame on a touch screen, the last rules of its stylesheet: as high as a finger needs (44px), and
// its text large (16px): a phone's browser zooms into a field of smaller text. Not a subtle select (a quiet control
// in a text); a textarea is as high as its lines, one line as high as a field.
const touchFieldCss = /* css */ `
  @media (pointer: coarse) {
    :host(:not([variant='subtle'])) :is(.frame, .input) {
      font-size: var(--ui-large-font-size);
    }

    :host(:not([variant='subtle'])) :is(.frame, .input:not(textarea, .frame .input)) {
      min-height: calc(2.75 * var(--ui-large-font-size));
    }

    /* A textarea of one line is as high, by its padding. */
    textarea.input {
      padding-block: calc((2.75 * var(--ui-large-font-size) - 1lh - 2px) / 2);
    }
  }
`;

// What every field has around its control: the label, the description, the message. The control's id is `control`:
// the label points to it, its `aria-describedby` to the description and the message (`describedBy()`).
const fieldPartsCss = /* css */ `
  /* A block: a field fills its container's width (a form's column, a dialog), like a form's rows; a narrower one
     gets its width from its container (a grid's track, a flex item's size). */
  :host {
    display: flex;
    flex-direction: column;
    gap: 0.25em;
    color: var(--ui-text-color);
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  .label {
    font-size: var(--ui-font-size);
    font-weight: 600;
  }

  .required-mark {
    margin-inline-start: 0.25em;
    color: var(--ui-danger-color);
  }

  .description {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
  }

  .error {
    color: var(--ui-danger-color);
    font-size: var(--ui-small-font-size);
  }

  /* The place of an overlay message, right below the field: only with the theme's overlay messages. */
  .error-anchor {
    display: none;
  }

  /* The theme's overlay messages: a badge right below the field, over what follows (a message moves no field), its
     text and border in the danger color, with an arrow pointing at the field. A popover in the top layer (\`FieldMessage\`: shown while
     the focus is in the field), so no container cuts it off (a dialog's body, a scrolling form); placed by CSS anchor
     positioning at its place in the field (\`.error-anchor\`: no height, the gap before it taken back; with the labels
     aside, right below the control, over the description). The anchor's name is the shadow tree's own. */
  @supports (--ui-error-placement: overlay) {
    .error-anchor {
      display: block;
      height: 0;
      margin-top: -0.25em;
      anchor-name: --field-error;
    }

    /* In a row of its own between the control and the description: the message lies over the description. */
    :host(:state(labels-aside)) .error-anchor {
      grid-row: 2;
      margin-top: 0;
    }

    .error[popover] {
      position-anchor: --field-error;
      inset: auto;
      top: anchor(bottom);
      inset-inline-start: anchor(start);
      box-sizing: border-box;
      width: max-content;
      /* A narrow field's message may be wider than the field: a short text stays on one line. */
      max-width: max(anchor-size(width), 19em);
      margin: 2px 0 0;
      padding: 0.35em 0.65em;
      border: 1px solid var(--ui-danger-color);
      border-radius: var(--ui-border-radius);
      background: var(--ui-field-background-color);
      color: var(--ui-danger-color);
      font-weight: 500;
      line-height: 1.35;
      box-shadow: 0 1px 4px rgb(0 0 0 / 25%);
      /* Gone with a field that is scrolled out of view. */
      position-visibility: anchors-visible;
    }

    /* The same gap with the labels aside (the inline message's margin there would win). */
    :host(:state(labels-aside)) .error[popover] {
      margin-top: 2px;
    }

    .error[popover]::before {
      content: '';
      display: inline-block;
      width: 1.05em;
      height: 1.05em;
      margin-inline-end: 0.5em;
      vertical-align: -0.2em;
      background-color: currentColor;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 5v14M18 11l-6-6-6 6'/%3E%3C/svg%3E")
        center / contain no-repeat;
    }
  }

  /* In a form layout with the labels aside: a subgrid of its columns, the label in the first (on the control's
     baseline, kept also when empty, so the control stays beside it), the control in the rest (a page's CSS may give the
     layout more than two), the description and the message below it. */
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

  :host(:state(labels-aside)) .label ~ * {
    grid-column: 2 / -1;
  }

  :host(:state(labels-aside)) .description {
    grid-row: 3;
    margin-top: 0.35em;
  }

  :host(:state(labels-aside)) .error {
    grid-row: 4;
    margin-top: 0.35em;
  }
`;

/**
 * Where a field's message (its element with the part `error`) shows, by the theme's `errorPlacement`: `inline`, in
 * the flow as it is; `overlay`, as a popover in the top layer while the message is not empty and the focus is in the
 * field, anchored at its place in the field (an element before it: `.error-anchor`).
 */
class FieldMessage {
  readonly #error: HTMLElement;

  readonly #placement: () => ErrorPlacement;

  #wired = false;

  /** `placement`: the theme's, asked each time (the provider may change the theme). */
  constructor(error: HTMLElement, placement: () => ErrorPlacement) {
    this.#error = error;
    this.#placement = placement;
  }

  /** After a render of the field (the message's text and `hidden` are set), and when the focus enters or leaves. */
  sync(): void {
    const error = this.#error;
    const root = error.getRootNode();

    // No Popover API: a test's DOM.
    if (!(root instanceof ShadowRoot) || typeof error.togglePopover !== 'function') {
      return;
    }

    if (!this.#wired) {
      this.#wired = true;
      error.before(element('div', { class: 'error-anchor' }));
      root.addEventListener('focusin', () => this.sync());
      root.addEventListener('focusout', () => this.sync());
    }

    if (this.#placement() !== 'overlay') {
      // Back in the flow (it also closes an open one).
      error.popover = null;

      return;
    }

    error.popover = 'manual';

    const show = !error.hidden && root.host.matches(':focus-within');

    if (show !== error.matches(':popover-open')) {
      error.togglePopover(show);
    }
  }
}

/** The label, the description and the message of a field, in its shadow root (the parts `label`, `description`, `error`). */
class FieldParts {
  readonly label: HTMLLabelElement;

  readonly description: HTMLDivElement;

  readonly error: HTMLDivElement;

  readonly #labelText: HTMLSpanElement;

  readonly #requiredMark: HTMLSpanElement;

  readonly #message: FieldMessage;

  /** `placement`: the theme's `errorPlacement`, asked each time. */
  constructor(placement: () => ErrorPlacement) {
    this.label = element('label', { class: 'label', part: 'label', for: 'control' });
    this.#labelText = element('span', {});
    this.#requiredMark = element('span', { class: 'required-mark', part: 'required-mark', 'aria-hidden': 'true' });
    this.#requiredMark.textContent = '*';
    this.label.append(this.#labelText, this.#requiredMark);
    this.description = element('div', { class: 'description', part: 'description', id: 'description' });
    this.error = element('div', { class: 'error', part: 'error', id: 'error' });
    this.#message = new FieldMessage(this.error, placement);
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
    this.#message.sync();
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

/**
 * Focuses the control of the first invalid field of a submit, shown first where it is not (a tab that is not
 * selected); the later ones leave the focus.
 */
function takeFocus(control: HTMLElement): void {
  if (focusTaken) {
    return;
  }

  focusTaken = true;
  queueMicrotask(() => {
    focusTaken = false;
  });
  focusRevealed(control);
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
