/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/meter/meter-element.js';
import type { MeterTone } from '../../index.js';
import { successColor, warningColor } from '../shared/badge-styles.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import { localeOf } from '../shared/texts.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { MeterElement };

const meterTones = ['neutral', 'info', 'success', 'warning', 'danger'] as const satisfies readonly MeterTone[];

const meterElementCss = /* css */ `
  :host {
    display: block;
    color: var(--ui-text-color);
    font-family: var(--ui-font-family);
    font-size: var(--ui-large-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  .texts {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75em;
    margin-block-end: 0.25em;
    line-height: 1.4;
  }

  .label {
    min-width: 0;
    overflow: hidden;
    font-size: var(--ui-font-size);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .value {
    flex: none;
    margin-inline-start: auto;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    font-variant-numeric: tabular-nums;
  }

  .track {
    height: 0.5em;
    overflow: hidden;
    border-radius: 0.25em;
    background: color-mix(in srgb, var(--ui-muted-text-color) 16%, transparent);
  }

  .fill {
    height: 100%;
    border-radius: inherit;
    background: currentColor;
    color: var(--ui-accent-color);

    &[data-tone='neutral'] {
      color: var(--ui-muted-text-color);
    }

    &[data-tone='success'] {
      color: ${successColor};
    }

    &[data-tone='warning'] {
      color: ${warningColor};
    }

    &[data-tone='danger'] {
      color: var(--ui-danger-color);
    }
  }

  /* The system's few colors take every background away. */
  @media (forced-colors: active) {
    .track {
      border: 1px solid CanvasText;
    }

    .fill {
      background: Highlight;
      forced-color-adjust: none;
    }
  }
`;

// Whether a text is a color. Without `CSS.supports` (a test's DOM) every text is one.
const isColor = (value: string) =>
  typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || CSS.supports('color', value);

/**
 * A meter: a bar that shows how much of something is used or reached (`value` of `max`), with a `label` and the
 * value as a text (`valueText`) above it, both optional. Its color says what the app knows about the value (`tone`),
 * or is a category's (`color`).
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-meter label="Website relaunch" value="118" max="160" value-text="118 of 160 h"></app-meter>
 * ```
 */
class MeterElement extends component({
  props: {
    value: {
      type: Number,
      default: 0,
      check: (value) => Number.isFinite(value) && value >= 0,
      attr: { reflected: true },
    },
    max: {
      type: Number,
      default: 100,
      check: (value) => Number.isFinite(value) && value > 0,
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    valueText: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    tone: {
      type: String,
      default: 'info' as MeterTone,
      check: (value) => meterTones.includes(value),
      attr: { reflected: true },
    },
    color: {
      type: String,
      default: '',
      check: (value) => value === '' || isColor(value),
      attr: { reflected: true },
    },
  },
  styles: themedStyles(meterElementCss),
}) implements api.MeterElement {
  readonly #host = createHost(this, () => this.#render());

  readonly #internals = this.attachInternals();

  #render(): VElement {
    const { value, max, label, valueText, tone, color } = this;
    const share = value / max;
    const filled = Math.min(share, 1);

    this.#internals.role = 'meter';
    this.#internals.ariaLabel = label === '' ? null : label;
    this.#internals.ariaValueMin = '0';
    this.#internals.ariaValueMax = String(max);
    this.#internals.ariaValueNow = String(Math.min(value, max));
    this.#internals.ariaValueText = valueText === '' ? this.#percentText(share) : valueText;

    return (
      <div>
        {(label !== '' || valueText !== '') && (
          <div class="texts">
            {label !== '' && <span class="label" part="label">{label}</span>}
            {valueText !== '' && <span class="value" part="value">{valueText}</span>}
          </div>
        )}
        <div class="track" part="track">
          <div
            class="fill"
            part="fill"
            data-tone={tone}
            style={`width: ${filled * 100}%${color === '' ? '' : `; color: ${color}`}`}
          />
        </div>
      </div>
    );
  }

  #percentText(share: number): string {
    return new Intl.NumberFormat(localeOf(this.#host.i18n), { style: 'percent' }).format(share);
  }
}
