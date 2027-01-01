import type * as api from '../../api/elements/text/text-element.js';
import type { TextSize, TextTone } from '../../api/elements/text/text-element.js';
import { successColor, warningColor } from '../shared/badge-styles.js';
import { component } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { TextElement };

const textSizes = ['small', 'medium', 'large'] as const satisfies readonly TextSize[];

const textTones = ['neutral', 'muted', 'success', 'warning', 'danger'] as const satisfies readonly TextTone[];

const textElementCss = /* css */ `
  :host {
    display: block;
    margin: 0;
    color: var(--ui-text-color);
    font-size: var(--ui-font-size);
    line-height: 1.5;
  }

  :host([hidden]) {
    display: none;
  }

  :host([size='small']) {
    font-size: var(--ui-small-font-size);
  }

  :host([size='large']) {
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([tone='muted']) {
    color: var(--ui-muted-text-color);
  }

  :host([tone='success']) {
    color: ${successColor};
  }

  :host([tone='warning']) {
    color: ${warningColor};
  }

  :host([tone='danger']) {
    color: var(--ui-danger-color);
  }
`;

/**
 * A text, e.g. a paragraph: its content in the default slot, in one of the theme's three text sizes and in the
 * color of its tone.
 *
 * ```html
 * <app-text size="small" tone="muted">Last changed on Dec 4, 2026.</app-text>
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
    tone: {
      type: String,
      default: 'neutral' as TextTone,
      check: (value) => (textTones as readonly string[]).includes(value),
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
