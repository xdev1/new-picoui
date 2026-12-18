import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { HeadingElement };

const headingElementCss = /* css */ `
  :host {
    display: block;
    margin: 0;
    color: var(--param-text-color);
    font-size: var(--param-heading2-font-size);
    font-weight: var(--param-heading-font-weight);
    line-height: 1.3;
    text-wrap: balance;
  }

  :host([hidden]) {
    display: none;
  }

  :host([level='1']) {
    font-size: var(--param-heading1-font-size);
  }

  :host([level='3']) {
    font-size: var(--param-heading3-font-size);
  }

  :host([level='4']) {
    font-size: var(--param-heading4-font-size);
  }

  :host([level='5']) {
    font-size: var(--param-heading5-font-size);
  }

  :host([level='6']) {
    font-size: var(--param-heading6-font-size);
  }
`;

/**
 * A heading of the page's outline: its text in the default slot, its `level` (1 to 6) for assistive tech and its
 * size, the theme's for that level.
 *
 * ```html
 * <app-heading level="1">Supervisory Board</app-heading>
 * ```
 */
class HeadingElement extends component({
  description: 'A heading of the page\'s outline, its size the theme\'s for its level.',
  props: {
    level: {
      type: Number,
      default: 2,
      check: (value) => Number.isInteger(value) && value >= 1 && value <= 6,
      attr: { reflected: true },
      description: 'Its level in the page\'s outline, from 1 to 6 (like `<h1>` to `<h6>`); also its size.',
    },
  },
  styles: themedStyles(headingElementCss),
  slots: {
    '': 'The heading\'s text.',
  },
}) {
  readonly #host = createHost(this);

  readonly #internals: ElementInternals;

  constructor() {
    super();

    this.#internals = this.attachInternals();
    this.#internals.role = 'heading';
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(document.createElement('slot'));
    this.#host.addController({ hostUpdate: () => this.#render() });
  }

  #render(): void {
    this.#internals.ariaLevel = String(this.level);
  }
}
