import type { TextSize } from '../../api/base.js';
import type * as api from '../../api/elements/text-element.js';
import { component } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import { constant } from '../shared/utils.js';

export { TextElement };

const textSizes = constant(['small', 'medium', 'large'] as const satisfies readonly TextSize[]);

const textElementCss = /* css */ `
  :host {
    display: block;
    margin: 0;
    color: var(--param-text-color);
    font-size: var(--param-font-size);
    line-height: 1.5;
  }

  :host([hidden]) {
    display: none;
  }

  :host([size='small']) {
    font-size: var(--param-small-font-size);
  }

  :host([size='large']) {
    font-size: var(--param-large-font-size);
    font-family: var(--param-font-family);
  }
`;

/**
 * A text, e.g. a paragraph: its content in the default slot, in one of the theme's three text sizes.
 *
 * ```html
 * <app-text size="small">Last changed on Dec 4, 2026.</app-text>
 * ```
 */
class TextElement extends component({
  props: {
    size: {
      type: String,
      default: 'medium' as TextSize,
      check: (value) => (textSizes as readonly string[]).includes(value),
      attr: { reflected: true },
    },
  },
  styles: themedStyles(textElementCss),
}) implements api.TextElement {
  constructor() {
    super();
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(document.createElement('slot'));
  }
}
