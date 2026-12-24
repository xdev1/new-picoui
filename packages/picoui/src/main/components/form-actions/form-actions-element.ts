import type * as api from '../../api/elements/form-actions/form-actions-element.js';
import { component, createHost } from '../shared/component.js';
import type { LabelsPlacement } from '../shared/form-layout-channel.js';
import { labelsOfParent, noLayout, showLabels, syncLabels } from '../shared/form-layout-channel.js';
import { themedStyles } from '../shared/stylesheet.js';

export { FormActionsElement };

const formActionsCss = /* css */ `
  :host {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5em;
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  /* In a form layout with the labels aside: in the fields' column. */
  :host(:state(aside-control)) {
    grid-column: 2;
  }
`;

/**
 * The buttons of a form or of a part of it, side by side (the default slot). In a form layout with the labels aside
 * they are in the fields' column, like a checkbox.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-form-actions><app-button>Save</app-button></app-form-actions>
 * ```
 */
class FormActionsElement extends component({
  props: {},
  styles: themedStyles(formActionsCss),
}) implements api.FormActionsElement {
  readonly #host = createHost(this);

  readonly #internals: ElementInternals;

  constructor() {
    super();

    this.#internals = this.attachInternals();
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(document.createElement('slot'));

    this.#host.addController({
      hostConnected: () => this[syncLabels](labelsOfParent(this)),
      hostDisconnected: () => this[syncLabels](noLayout),
    });
  }

  /** Internal: its form layout's placement of the labels changed. */
  [syncLabels](placement: LabelsPlacement): void {
    showLabels(this.#internals, placement, true);
  }
}
