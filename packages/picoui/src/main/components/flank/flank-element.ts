import type { FlankSide } from '../../api/base.js';
import type * as api from '../../api/elements/flank-element.js';
import { component, createHost } from '../shared/component.js';
import { alignCss, alignProp, cssLength, gapCss, gapProp, LengthStyle } from '../shared/layout.js';
import { themedStyles } from '../shared/stylesheet.js';
import { constant } from '../shared/utils.js';

export { FlankElement };

const sides = constant(['start', 'end'] as const satisfies readonly FlankSide[]);

// Two children in a row that wraps: the flank as wide as its content (or `flankWidth`), the other one growing into the
// rest. Once the other one would be narrower than `contentMinWidth`, the row wraps: each child on its own line, as wide
// as the element.
const flankElementCss = /* css */ `
  :host {
    display: flex;
    flex-wrap: wrap;
  }

  :host([hidden]) {
    display: none;
  }

  ::slotted(*) {
    flex-grow: 999;
    flex-basis: 0;
  }

  :host(:not([side='end'])) ::slotted(:first-child),
  :host([side='end']) ::slotted(:last-child) {
    flex-grow: 1;
  }

  ${gapCss}
  ${alignCss('start')}
`;

/**
 * A flank: two children side by side, one keeping its own width (the flank: a picture, a navigation, a form's
 * labels), the other growing into the rest; stacked when the other one would get too narrow. No breakpoints: it
 * follows its own width.
 *
 * ```html
 * <app-flank flank-width="15em"><nav>…</nav><main>…</main></app-flank>
 * ```
 */
class FlankElement extends component({
  props: {
    gap: gapProp,
    align: alignProp('start'),
    side: {
      type: String,
      default: 'start' as FlankSide,
      check: (value) => (sides as readonly string[]).includes(value),
      attr: { reflected: true },
    },
    flankWidth: {
      type: String,
      default: '',
      check: (value) => value === '' || cssLength(value),
      attr: { reflected: true },
    },
    contentMinWidth: {
      type: String,
      default: '50%',
      check: (value) => cssLength(value),
      attr: { reflected: true },
    },
  },
  styles: themedStyles(flankElementCss),
}) implements api.FlankElement {
  readonly #host = createHost(this);

  readonly #lengths = new LengthStyle();

  constructor() {
    super();
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#lengths.element, document.createElement('slot'));
    this.#host.addController({ hostUpdate: () => this.#render() });
  }

  #render(): void {
    const [flank, other] = this.side === 'end' ? [':last-child', ':first-child'] : [':first-child', ':last-child'];
    const flankWidth = this.flankWidth === '' ? 'auto' : this.flankWidth;

    this.#lengths.write(/* css */ `
      ::slotted(${flank}) {
        flex-basis: ${flankWidth};
      }

      ::slotted(${other}) {
        min-inline-size: ${this.contentMinWidth};
      }
    `);
  }
}
