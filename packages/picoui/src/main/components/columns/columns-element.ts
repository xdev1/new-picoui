import type * as api from '../../api/elements/columns/columns-element.js';
import { component, createHost } from '../shared/component.js';
import { alignCss, alignProp, gapCss, gapProp, LengthStyle } from '../shared/layout.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { ColumnSource } from './column-channel.js';
import { columnCount, syncColumn } from './column-channel.js';

export { ColumnsElement };

// The element is the container its columns ask for their steps (`@container` in their own stylesheets).
const columnsElementCss = /* css */ `
  :host {
    display: grid;
    container-type: inline-size;
  }

  :host([hidden]) {
    display: none;
  }

  ${gapCss}
  ${alignCss('stretch')}
`;

/**
 * A grid of a fixed number of columns of equal width (`columns`, 12 by default), whose children say how many of them
 * each spans: a column element each, `<ui-column span="6">`. No breakpoints of the screen: its columns follow its own
 * width (`span-medium`, `span-large`).
 *
 * ```html
 * <app-columns>
 *   <app-column span-medium="8">Main</app-column>
 *   <app-column span-medium="4">Side</app-column>
 * </app-columns>
 * ```
 */
class ColumnsElement extends component({
  props: {
    columns: {
      type: Number,
      default: 12,
      check: (value) => Number.isInteger(value) && value >= 1,
      attr: { reflected: true },
    },
    gap: gapProp,
    align: alignProp('stretch'),
  },
  styles: themedStyles(columnsElementCss),
}) implements api.ColumnsElement {
  readonly #host = createHost(this);

  readonly #lengths = new LengthStyle();

  #count = 0;

  constructor() {
    super();
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#lengths.element, document.createElement('slot'));
    this.#host.addController({ hostUpdate: () => this.#render() });
  }

  /** Internal: the number of columns, which a column's span is cut to. */
  [columnCount](): number {
    return this.columns;
  }

  #render(): void {
    this.#lengths.write(/* css */ `
      :host {
        grid-template-columns: repeat(${this.columns}, minmax(0, 1fr));
      }
    `);

    if (this.#count !== this.columns) {
      this.#count = this.columns;

      for (const child of this.children) {
        if (syncColumn in child) {
          (child as unknown as ColumnSource)[syncColumn]();
        }
      }
    }
  }
}
