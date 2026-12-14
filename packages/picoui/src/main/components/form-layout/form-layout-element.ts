import type { FormLayoutLabels } from '../../api/base.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { childrenOfLayout, labelsOf, NO_LAYOUT, syncLabels } from '../shared/form-layout-channel.js';
import { constant } from '../shared/utils.js';

export { FormLayoutElement };

const LABELS = constant<readonly FormLayoutLabels[]>(['above', 'aside', 'aside-start']);

// Below this width (in the layout's `em`) the labels go above their fields: beside them there is no room.
const MIN_ASIDE_WIDTH_EM = 20;

// A grid of one column; with the labels aside two, the first as wide as the longest label. Its fields place
// themselves (a subgrid of both columns, a checkbox in the second); any other child spans both.
const FORM_LAYOUT_CSS = /* css */ `
  :host {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  :host([hidden]) {
    display: none;
  }

  :host(:state(aside)) {
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 1rem;
  }

  ::slotted(:not(:state(labels-aside), :state(aside-control))) {
    grid-column: 1 / -1;
  }

  /* A fieldset is a section of the layout: without a box of its own, its fields in the layout's columns (a grid's
     columns do not reach through a fieldset). Its legend is the app's to place (e.g. across both columns). */
  :host(:state(aside)) ::slotted(fieldset) {
    display: contents;
  }
`;

// One stylesheet for every form layout, made on first use (not on import: no DOM on the server).
let styleSheet: CSSStyleSheet | undefined;

type LabelsChild = Element & { [syncLabels]?: (placement: LabelsPlacement) => void };

/**
 * A form's layout: its fields one below the other, with `labels` `aside` or `aside-start` their labels beside them in
 * a column of their own, as wide as the longest label, aligned to its end or its start. Where the layout is too narrow (less than 20em), the
 * labels stay above. Only its direct children are laid out, and the children of its sections (a `<fieldset>`: no
 * box then, its legend the app's to place; a form section), as deep as they nest; a field in a `<div>` keeps its
 * label above. A
 * checkbox and a switch keep their own label after the box, in the fields' column; any other element spans both.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-form-layout labels="aside"><app-text-field label="Name"></app-text-field></app-form-layout>
 * ```
 */
class FormLayoutElement extends HTMLElement {
  static readonly observedAttributes = ['labels'];

  readonly #internals: ElementInternals;

  readonly #resize: ResizeObserver | undefined;

  #wide = true;

  #placement: LabelsPlacement = NO_LAYOUT;

  constructor() {
    super();

    this.#internals = this.attachInternals();

    const root = this.attachShadow({ mode: 'open' });

    if (styleSheet === undefined) {
      styleSheet = new CSSStyleSheet();
      styleSheet.replaceSync(FORM_LAYOUT_CSS);
    }

    root.adoptedStyleSheets = [styleSheet];

    const slot = document.createElement('slot');

    slot.addEventListener('slotchange', () => this.#sync(true));
    root.append(slot);

    this.#resize = typeof ResizeObserver === 'undefined'
      ? undefined
      : new ResizeObserver(([entry]) => {
        const em = Number.parseFloat(getComputedStyle(this).fontSize) || 16;
        const wide = entry!.contentRect.width >= MIN_ASIDE_WIDTH_EM * em;

        if (wide !== this.#wide) {
          this.#wide = wide;
          this.#sync(false);
        }
      });
  }

  /** Where the fields' labels go: `above` (the default; also for a missing or invalid attribute), `aside`, `aside-start`. */
  get labels(): FormLayoutLabels {
    return enumAttribute(this.getAttribute('labels'), LABELS, 'above');
  }

  set labels(value: FormLayoutLabels) {
    this.setAttribute('labels', checkedValue(value, LABELS, 'labels'));
  }

  connectedCallback(): void {
    this.#resize?.observe(this);
    this.#sync(false);
  }

  disconnectedCallback(): void {
    this.#resize?.disconnect();
  }

  attributeChangedCallback(): void {
    this.#sync(false);
  }

  /** Internal: the placement for a child connected later. */
  [labelsOf](): LabelsPlacement {
    return this.#placement;
  }

  // `all`: the children changed, so each gets the placement, not only on a change of it.
  #sync(all: boolean): void {
    const labels = this.labels;
    const aside = labels !== 'above' && this.#wide;
    const start = labels === 'aside-start';
    const changed = aside !== this.#placement.aside || start !== this.#placement.start;

    if (changed) {
      this.#placement = { aside, start };

      const states = (this.#internals as Partial<Pick<ElementInternals, 'states'>>).states;

      if (aside) {
        states?.add('aside');
      } else {
        states?.delete('aside');
      }
    }

    if (changed || all) {
      for (const child of childrenOfLayout(this) as LabelsChild[]) {
        child[syncLabels]?.(this.#placement);
      }
    }
  }
}
