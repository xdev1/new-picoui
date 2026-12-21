import type * as api from '../../api/elements/heading/heading-element.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { HeadingElement };

const headingElementCss = /* css */ `
  :host {
    display: block;
    margin: 0;
    color: var(--ui-text-color);
    font-family: var(--ui-font-family);
    font-size: var(--ui-heading2-font-size);
    font-weight: var(--ui-heading-font-weight);
    line-height: 1.3;
    text-wrap: balance;
  }

  :host([hidden]) {
    display: none;
  }

  :host([level='1']) {
    font-size: var(--ui-heading1-font-size);
  }

  :host([level='3']) {
    font-size: var(--ui-heading3-font-size);
  }

  :host([level='4']) {
    font-size: var(--ui-heading4-font-size);
  }

  :host([level='5']) {
    font-size: var(--ui-heading5-font-size);
  }

  :host([level='6']) {
    font-size: var(--ui-heading6-font-size);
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
  props: {
    level: {
      type: Number,
      default: 2,
      check: (value) => Number.isInteger(value) && value >= 1 && value <= 6,
      attr: { reflected: true },
    },
  },
  styles: themedStyles(headingElementCss),
}) implements api.HeadingElement {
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
