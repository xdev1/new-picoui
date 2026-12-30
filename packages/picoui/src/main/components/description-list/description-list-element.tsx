/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/description-list/description-list-element.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { DescriptionListElement };

// A grid of two columns, the labels' as wide as the longest label; an entry (a slotted item element) is a subgrid
// of both, its label at the end of its column (the value places itself). In a narrow list one column: each label
// above its value, at the start.
const descriptionListCss = /* css */ `
  :host {
    display: block;
    container-type: inline-size;
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  .list {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.5em 1.5em;
    color: var(--ui-text-color);
  }

  ::slotted(*) {
    justify-items: end;
  }

  @container (width < 17.5em) {
    .list {
      grid-template-columns: minmax(0, 1fr);
    }

    ::slotted(*) {
      justify-items: normal;
    }
  }
`;

/**
 * A description list: labels with their values, e.g. a record's fields. Its entries are its item elements
 * (`DescriptionListItemElement`), each a label and, as its content, the value. The labels are in a column as wide
 * as the longest one, aligned to its end, the values beside them; in a narrow list each label is above its value. A list for assistive
 * tech.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-description-list>
 *   <app-description-list-item label="Status">Planned</app-description-list-item>
 * </app-description-list>
 * ```
 */
class DescriptionListElement extends component({
  props: {},
  styles: themedStyles(descriptionListCss),
}) implements api.DescriptionListElement {
  constructor() {
    super();

    this.attachInternals().role = 'list';
    createHost(this, () => this.#render());
  }

  #render(): VElement {
    return (
      <div class="list" part="list">
        <slot />
      </div>
    );
  }
}
