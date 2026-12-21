import type * as api from '../../api/elements/column/column-element.js';
import type { ColumnsOwner } from '../columns/column-channel.js';
import { columnCount, syncColumn } from '../columns/column-channel.js';
import { component, createHost } from '../shared/component.js';
import { LengthStyle } from '../shared/layout.js';
import { themedStyles } from '../shared/stylesheet.js';

export { ColumnElement };

// The widths of the columns element from which the steps count, mobile first.
const MEDIUM_WIDTH = '36em';

const LARGE_WIDTH = '60em';

// The number of columns outside a columns element.
const DEFAULT_COUNT = 12;

const columnElementCss = /* css */ `
  :host {
    display: block;
    min-width: 0;
  }

  :host([hidden]) {
    display: none;
  }
`;

const spanProp = {
  type: Number,
  default: null as number | null,
  check: (value: number) => (Number.isInteger(value) || value === Infinity) && value >= 1,
  attr: { reflected: true },
};

const startProp = {
  type: Number,
  default: null as number | null,
  check: (value: number) => Number.isInteger(value) && value >= 1,
  attr: { reflected: true },
};

/**
 * A child of a columns element: how many of its columns it spans (`span`; all by default), from which column on
 * (`start`; the next free place by default), and from the columns element's medium and large widths on
 * (`span-medium`, `span-large`, `start-medium`, `start-large`; the step below by default). A span larger than the
 * columns is cut to them.
 *
 * ```html
 * <app-column span="12" span-medium="6" span-large="4">…</app-column>
 * ```
 */
class ColumnElement extends component({
  props: {
    span: {
      type: Number,
      default: Infinity,
      check: (value) => (Number.isInteger(value) || value === Infinity) && value >= 1,
      attr: { reflected: true },
    },
    spanMedium: spanProp,
    spanLarge: spanProp,
    start: startProp,
    startMedium: startProp,
    startLarge: startProp,
    rowSpan: {
      type: Number,
      default: 1,
      check: (value) => Number.isInteger(value) && value >= 1,
      attr: { reflected: true },
    },
  },
  styles: themedStyles(columnElementCss),
}) implements api.ColumnElement {
  readonly #host = createHost(this);

  readonly #lengths = new LengthStyle();

  constructor() {
    super();
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#lengths.element, document.createElement('slot'));
    this.#host.addController({
      // Its parent may be another columns element now.
      hostConnected: () => this.#host.requestUpdate(),
      hostUpdate: () => this.#render(),
    });
  }

  /** Internal: the columns element's count changed. */
  [syncColumn](): void {
    this.#host.requestUpdate();
  }

  #render(): void {
    const count = this.#count();
    const medium = { span: this.spanMedium ?? this.span, start: this.startMedium ?? this.start };
    const large = { span: this.spanLarge ?? medium.span, start: this.startLarge ?? medium.start };

    // The container is the columns element, the nearest one around the column with a size container.
    this.#lengths.write(/* css */ `
      :host {
        grid-column: ${placement(this.span, this.start, count)};
        grid-row: span ${this.rowSpan};
      }

      @container (min-width: ${MEDIUM_WIDTH}) {
        :host {
          grid-column: ${placement(medium.span, medium.start, count)};
        }
      }

      @container (min-width: ${LARGE_WIDTH}) {
        :host {
          grid-column: ${placement(large.span, large.start, count)};
        }
      }
    `);
  }

  #count(): number {
    const parent = this.parentElement;

    return parent !== null && columnCount in parent
      ? (parent as unknown as ColumnsOwner)[columnCount]()
      : DEFAULT_COUNT;
  }
}

// A column's `grid-column`: its span cut to the columns from its start on (a larger one would add columns).
function placement(span: number, start: number | null, count: number): string {
  if (start === null) {
    return `span ${Math.min(span, count)}`;
  }

  const first = Math.min(start, count);

  return `${first} / span ${Math.min(span, count - first + 1)}`;
}
