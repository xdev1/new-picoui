import type * as api from '../../api/elements/form-section/form-section-element.js';
import { component, createHost } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { formSection, labelsOfParent, noLayout, showLabels, syncLabels } from '../shared/form-layout-channel.js';
import { themedStyles } from '../shared/stylesheet.js';

export { FormSectionElement };

// Without a box of its own (`display: contents`): its header and its fields are items of the form layout's grid (or of
// any form's flow), so the fields line up with the layout's others. The header spans both columns.
const formSectionCss = /* css */ `
  :host {
    display: contents;
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  /* Quieter than the fields' labels, which are as large and in the text color. */
  .header {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5em;
    margin-top: 0.5em;
    padding-bottom: 0.125em;
    border-bottom: 1px solid var(--ui-divider-color);
    color: color-mix(in srgb, var(--ui-muted-text-color) 75%, var(--ui-text-color));
  }

  .header[hidden] {
    display: none;
  }

  .heading {
    font-size: calc(0.93 * var(--ui-font-size));
    font-weight: normal;
    line-height: 1.3;
  }

  .actions {
    display: flex;
    gap: 0.5em;
  }

  /* In a form layout with the labels aside, the layout's own rules for its children, which do not reach the
     section's: what is no field spans both columns, a fieldset has no box. */
  :host(:state(labels-aside)) .fields::slotted(:not(:state(labels-aside), :state(aside-control))) {
    grid-column: 1 / -1;
  }

  :host(:state(labels-aside)) .fields::slotted(fieldset) {
    display: contents;
  }
`;

/**
 * A section of a form: a heading (`heading`) with the section's actions at its end (the slot `actions`, e.g. a
 * button), above its fields (the default slot). It has no box, so in a form layout its fields line up with the
 * layout's others. A group for assistive tech, named by its heading. It does not disable its fields: a native
 * `<fieldset disabled>` around it does (also every other control in it).
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-form-section heading="Address"><app-text-field label="City"></app-text-field></app-form-section>
 * ```
 */
class FormSectionElement extends component({
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: themedStyles(formSectionCss),
}) implements api.FormSectionElement {
  readonly #host = createHost(this);

  readonly #internals: ElementInternals;

  readonly #header: HTMLDivElement;

  readonly #heading: HTMLSpanElement;

  constructor() {
    super();

    this.#internals = this.attachInternals();
    this.#internals.role = 'group';
    this.#header = document.createElement('div');
    this.#header.className = 'header';
    this.#header.setAttribute('part', 'header');
    this.#heading = document.createElement('span');
    this.#heading.className = 'heading';
    this.#heading.setAttribute('part', 'heading');

    const actions = document.createElement('slot');

    actions.name = 'actions';
    actions.className = 'actions';
    actions.addEventListener('slotchange', () => this.#host.requestUpdate());
    this.#header.append(this.#heading, actions);

    const fields = document.createElement('slot');

    fields.className = 'fields';
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#header, fields);

    this.#host.addController({
      hostConnected: () => this[syncLabels](labelsOfParent(this)),
      hostDisconnected: () => this[syncLabels](noLayout),
      hostUpdate: () => this.#render(),
    });
  }

  /** Internal: the mark of a section, which passes the form layout on to its fields. */
  readonly [formSection] = true;

  /** Internal: its form layout's placement of the labels changed. */
  [syncLabels](placement: LabelsPlacement): void {
    showLabels(this.#internals, placement);
  }

  #render(): void {
    const heading = this.heading;

    this.#heading.textContent = heading;
    this.#internals.ariaLabel = heading === '' ? null : heading;
    this.#header.hidden = heading === '' && !this.querySelector(':scope > [slot="actions"]');
  }
}
