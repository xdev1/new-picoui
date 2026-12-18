import { component, createHost } from '../shared/component.js';
import { cssLength, gapCss, gapProp, LengthStyle } from '../shared/layout.js';
import { themedStyles } from '../shared/stylesheet.js';

export { GridElement };

const gridElementCss = /* css */ `
  :host {
    display: grid;
  }

  :host([hidden]) {
    display: none;
  }

  ${gapCss}
`;

/**
 * A grid: its children in columns of equal width, as many as fit, each at least `minColumnWidth` wide (cards, tiles).
 * No breakpoints: it follows its own width; narrower than one column, one column as wide as the element.
 *
 * ```html
 * <app-grid min-column-width="12em">…</app-grid>
 * ```
 */
class GridElement extends component({
  description: 'A grid: its children in columns of equal width, as many as fit, each at least `minColumnWidth` wide.',
  props: {
    gap: gapProp,
    minColumnWidth: {
      type: String,
      default: '15em',
      check: (value) => cssLength(value),
      attr: { reflected: true },
      description: 'The least width of a column (a CSS length); as many columns as fit.',
    },
  },
  styles: themedStyles(gridElementCss),
  slots: {
    '': 'The children, a cell each.',
  },
}) {
  readonly #host = createHost(this);

  readonly #lengths = new LengthStyle();

  constructor() {
    super();
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#lengths.element, document.createElement('slot'));
    this.#host.addController({ hostUpdate: () => this.#render() });
  }

  #render(): void {
    this.#lengths.write(/* css */ `
      :host {
        grid-template-columns: repeat(auto-fill, minmax(min(${this.minColumnWidth}, 100%), 1fr));
      }
    `);
  }
}
