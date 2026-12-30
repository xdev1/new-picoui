/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/description-list-item/description-list-item-element.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { DescriptionListItemElement };

// A subgrid of the list's columns, so the labels of all entries are one column; in a list of one column the label
// is above the value, without a gap. The two texts have the theme's `fontSize` themselves.
const descriptionListItemCss = /* css */ `
  :host {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: baseline;
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  /* Where the label is in its column, the list says. */
  .item {
    display: contents;
    justify-items: inherit;
  }

  .label {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);
    line-height: 1.5;
  }

  .value {
    justify-self: stretch;
    min-width: 0;
    font-size: var(--ui-font-size);
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
`;

/**
 * An entry of a description list, as its direct child: its label (`label`) and, as its content, the value: a
 * text, or anything else (a badge, a link). A list item for assistive tech, read as the label, then the value.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-description-list-item label="Status">Planned</app-description-list-item>
 * ```
 */
class DescriptionListItemElement extends component({
  props: {
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: themedStyles(descriptionListItemCss),
}) implements api.DescriptionListItemElement {
  constructor() {
    super();

    this.attachInternals().role = 'listitem';
    createHost(this, () => this.#render());
  }

  #render(): VElement {
    return (
      <div class="item">
        <span class="label" part="label">{this.label}</span>
        <span class="value" part="value">
          <slot />
        </span>
      </div>
    );
  }
}
