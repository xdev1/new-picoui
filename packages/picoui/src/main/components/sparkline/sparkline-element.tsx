/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/sparkline/sparkline-element.js';
import type { SparklineAppearance, SparklineCurve, SparklineTone } from '../../index.js';
import { successColor, warningColor } from '../shared/badge-styles.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { linePathOf, numbersOf } from './path.js';

export { SparklineElement };

const VALUES_ATTRIBUTE = 'values';
const GRADIENT_ID = 'fade';

const sparklineAppearances = ['line', 'filled', 'gradient'] as const satisfies readonly SparklineAppearance[];
const sparklineCurves = ['linear', 'smooth', 'step'] as const satisfies readonly SparklineCurve[];
const sparklineTones = ['neutral', 'info', 'success', 'warning', 'danger'] as const satisfies readonly SparklineTone[];

const sparklineElementCss = /* css */ `
  :host {
    display: inline-block;
    width: 4em;
    height: 1em;
    vertical-align: middle;
    color: var(--ui-accent-color);
  }

  :host([hidden]) {
    display: none;
  }

  :host([tone='neutral']) {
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

  /* The line's width is inside the box: a peak's line is not cut. */
  .sparkline {
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    padding: 1px;
    overflow: visible;
  }

  .line {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5px;
    stroke-linecap: round;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  .fill {
    stroke: none;
    fill: currentColor;
    fill-opacity: 0.16;

    &[data-appearance='gradient'] {
      fill: url(#${GRADIENT_ID});
      fill-opacity: 1;
    }
  }

  .fade-start {
    stop-color: currentColor;
    stop-opacity: 0.32;
  }

  .fade-end {
    stop-color: currentColor;
    stop-opacity: 0;
  }

  @media (forced-colors: active) {
    :host {
      color: CanvasText;
    }
  }
`;

/**
 * A sparkline: a small line chart without axes of its `values`, as a `line`, `filled` or with a `gradient` below it
 * (`appearance`), straight, smooth or in steps (`curve`), in the color of its `tone`.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-sparkline values="3 5 4 8 6 9" label="Notes per day, rising"></app-sparkline>
 * ```
 */
class SparklineElement extends component({
  props: {
    values: {
      type: Array,
      default: [] as readonly number[],
      check: (value) => value.every((entry) => typeof entry === 'number' && Number.isFinite(entry)),
    },
    appearance: {
      type: String,
      default: 'line' as SparklineAppearance,
      check: (value) => sparklineAppearances.includes(value),
      attr: { reflected: true },
    },
    curve: {
      type: String,
      default: 'linear' as SparklineCurve,
      check: (value) => sparklineCurves.includes(value),
      attr: { reflected: true },
    },
    tone: {
      type: String,
      default: 'info' as SparklineTone,
      check: (value) => sparklineTones.includes(value),
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  observedAttributes: [VALUES_ATTRIBUTE],
  styles: themedStyles(sparklineElementCss),
}) implements api.SparklineElement {
  readonly #internals = this.attachInternals();

  constructor() {
    super();
    createHost(this, () => this.#render());
  }

  #render(): VElement {
    const { appearance, curve, label } = this;
    const values = this.values.length > 0 ? this.values : numbersOf(this.getAttribute(VALUES_ATTRIBUTE) ?? '');
    const path = linePathOf(values, curve);

    this.#internals.role = label === '' ? null : 'img';
    this.#internals.ariaLabel = label === '' ? null : label;
    this.#internals.ariaHidden = label === '' ? 'true' : null;

    return (
      <svg class="sparkline" part="sparkline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {appearance === 'gradient' && (
          <defs>
            <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
              <stop class="fade-start" offset="0" />
              <stop class="fade-end" offset="1" />
            </linearGradient>
          </defs>
        )}
        {path !== undefined && appearance !== 'line' && (
          <path class="fill" part="fill" data-appearance={appearance} d={path.area} />
        )}
        {path !== undefined && <path class="line" part="line" d={path.line} />}
      </svg>
    );
  }
}
