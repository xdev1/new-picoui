import type { LayoutGap } from '../../api/base.js';
import { component, createHost } from '../shared/component.js';
import { cssLength, gapProp, LengthStyle } from '../shared/layout.js';
import { themedStyles } from '../shared/stylesheet.js';

export { CenterElement };

const centerElementCss = /* css */ `
  :host {
    display: block;
    box-sizing: content-box;
    margin-inline: auto;
  }

  :host([hidden]) {
    display: none;
  }

  :host([gutter='small']) {
    padding-inline: 0.5em;
  }

  :host([gutter='medium']) {
    padding-inline: 1em;
  }

  :host([gutter='large']) {
    padding-inline: 2em;
  }
`;

/**
 * A center: its content in a column of at most `maxWidth`, centered in its container (a page's content, a readable
 * text), with a `gutter` on both sides that stays when the container is narrower.
 *
 * ```html
 * <app-center max-width="40em" gutter="medium">…</app-center>
 * ```
 */
class CenterElement extends component({
  description: 'A center: its content in a column of at most `maxWidth`, centered in its container.',
  props: {
    maxWidth: {
      type: String,
      default: '60em',
      check: (value) => cssLength(value),
      attr: { reflected: true },
      description: 'The widest its content gets (a CSS length), without the gutter.',
    },
    gutter: {
      ...gapProp,
      default: 'none' as LayoutGap,
      description:
        'The space on both sides, also in a narrow container: `none` (the default), `small`, `medium` or `large`.',
    },
  },
  styles: themedStyles(centerElementCss),
  slots: {
    '': 'The content.',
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
        max-inline-size: ${this.maxWidth};
      }
    `);
  }
}
