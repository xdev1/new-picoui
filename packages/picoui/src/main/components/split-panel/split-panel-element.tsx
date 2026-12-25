/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/split-panel/split-panel-element.js';
import type { SplitPanelOrientation, SplitPanelPane } from '../../index.js';
import { component, createHost } from '../shared/component.js';
import { cssLength } from '../shared/layout.js';
import { createLocalizer } from '../shared/texts.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { splitPanelStyles } from './styles.js';

export { SplitPanelElement };

const panes = ['start', 'end'] as const satisfies readonly SplitPanelPane[];

const orientations = ['horizontal', 'vertical'] as const satisfies readonly SplitPanelOrientation[];

// What an arrow key moves the divider by, and with Shift, in the element's `em`.
const KEY_STEP = 1;
const LARGE_KEY_STEP = 5;

// A length, or none.
const optionalLength = (value: string) => value === '' || cssLength(value);

// A size in the unit of a length the app gave (`15em`: `em`), so a drag keeps the app's unit; any other length
// (`calc(…)`) becomes pixels.
function inUnitOf(length: string, pixels: number, em: number, whole: number): string {
  const unit = /^[\d.]+(px|em|rem|%)$/.exec(length.trim())?.[1] ?? 'px';
  const rounded = (value: number, digits: number) => String(Number(value.toFixed(digits)));

  switch (unit) {
    case 'em':
      return `${rounded(pixels / em, 3)}em`;
    case 'rem':
      return `${
        rounded(pixels / (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16), 3)
      }rem`;
    case '%':
      return whole > 0 ? `${rounded((pixels / whole) * 100, 2)}%` : length;
    default:
      return `${rounded(pixels, 0)}px`;
  }
}

/**
 * Two panes (the slots `start` and `end`) with a divider between them, which the user drags, or moves with the arrow
 * keys, to give one of them more room. The `primary` pane has the `position`'s size, the other the rest. Smaller than
 * `singleBelow`, only the `shown` pane shows.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-split-panel position="15em" min="10em">
 *   <nav slot="start">…</nav>
 *   <main slot="end">…</main>
 * </app-split-panel>
 * ```
 */
class SplitPanelElement extends component({
  props: {
    position: {
      type: String,
      default: '50%',
      check: (value) => cssLength(value),
      attr: { reflected: true },
    },
    primary: {
      type: String,
      default: 'start' as SplitPanelPane,
      check: (value) => (panes as readonly string[]).includes(value),
      attr: { reflected: true },
    },
    min: {
      type: String,
      default: '',
      check: optionalLength,
      attr: { reflected: true },
    },
    max: {
      type: String,
      default: '',
      check: optionalLength,
      attr: { reflected: true },
    },
    orientation: {
      type: String,
      default: 'horizontal' as SplitPanelOrientation,
      check: (value) => (orientations as readonly string[]).includes(value),
      attr: { reflected: true },
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    singleBelow: {
      type: String,
      default: '',
      check: optionalLength,
      attr: { reflected: true },
    },
    shown: {
      type: String,
      default: 'end' as SplitPanelPane,
      check: (value) => (panes as readonly string[]).includes(value),
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: splitPanelStyles,
  events: {
    input: {
      type: Event,
    },
    change: {
      type: Event,
    },
    toggle: {
      type: Event,
    },
  },
}) implements api.SplitPanelElement {
  readonly #host = createHost(this, () => this.#render());

  readonly #resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => this.#measure());

  #single = false;

  // The primary pane's share of the panes' room, in percent: the divider's value for assistive tech.
  #share = 50;

  // The position the app gave: where a double click puts the divider back. Not one the user's moving set.
  #given = '50%';

  #moved: string | undefined;

  // The position when the drag began; `undefined`: no drag.
  #dragStart: string | undefined;

  // Where the divider was grabbed: how far the pointer is from the primary pane's size, kept while dragging.
  #grab = 0;

  constructor() {
    super();

    this.#host.addController({
      hostConnected: () => this.#resizes?.observe(this),
      hostDisconnected: () => this.#resizes?.disconnect(),
      hostUpdate: () => {
        if (this.position !== this.#moved) {
          this.#given = this.position;
          this.#moved = undefined;
        }
      },
      hostUpdated: () => this.#measure(),
    });
  }

  get single(): boolean {
    return this.#single;
  }

  get #vertical(): boolean {
    return this.orientation === 'vertical';
  }

  // The size along the panes' direction.
  #sizeOf(element: Element): number {
    const box = element.getBoundingClientRect();

    return this.#vertical ? box.height : box.width;
  }

  // Whether one pane shows, and the divider's value, from the sizes as they are.
  #measure(): void {
    const root = this.shadowRoot!;
    const whole = this.#sizeOf(this);

    // Not laid out (a hidden part of the page): as before.
    if (whole === 0) {
      return;
    }

    const limit = root.querySelector('.single-below');
    const single = limit !== null && whole < this.#sizeOf(limit);

    if (single !== this.#single) {
      this.#single = single;
      this.#host.requestUpdate();
      this.dispatchEvent(new Event('toggle'));

      return;
    }

    const pane = root.querySelector(`.pane[data-pane='${this.primary}']`);
    const room = this.#room();

    if (!single && pane !== null && room > 0) {
      const share = Math.round((this.#sizeOf(pane) / room) * 100);

      if (share !== this.#share) {
        this.#share = share;
        this.#host.requestUpdate();
      }
    }
  }

  // The room of both panes: the element's size without the divider.
  #room(): number {
    const divider = this.shadowRoot!.querySelector('.divider');

    return this.#sizeOf(this) - (divider === null ? 0 : this.#sizeOf(divider));
  }

  #primarySize(): number {
    const pane = this.shadowRoot!.querySelector(`.pane[data-pane='${this.primary}']`);

    return pane === null ? 0 : this.#sizeOf(pane);
  }

  // The primary pane gets a size, as near to the wanted one as its limits allow; `input` when it changed.
  #resize(pixels: number): void {
    const em = Number.parseFloat(getComputedStyle(this).fontSize) || 16;
    const room = this.#room();
    const before = this.position;
    const set = (size: number) => {
      this.#moved = inUnitOf(before, Math.max(0, Math.min(size, room)), em, room);
      this.position = this.#moved;
    };

    set(pixels);

    // What the limits made of it (reading the shadow root renders first): the position is the size that shows.
    const shown = this.#primarySize();

    if (Math.abs(shown - pixels) > 0.5) {
      set(shown);
    }

    if (this.position !== before) {
      this.dispatchEvent(new Event('input'));
    }
  }

  // Where the pointer is, as the primary pane's size.
  #sizeAt(event: PointerEvent): number {
    const box = this.getBoundingClientRect();
    const rtl = getComputedStyle(this).direction === 'rtl';
    const fromStart = this.#vertical
      ? event.clientY - box.top
      : rtl
      ? box.right - event.clientX
      : event.clientX - box.left;

    return this.primary === 'start' ? fromStart : this.#sizeOf(this) - fromStart;
  }

  #onPointerDown(event: PointerEvent): void {
    if (this.disabled || event.button !== 0) {
      return;
    }

    event.preventDefault();

    const divider = event.currentTarget as HTMLElement;

    divider.setPointerCapture(event.pointerId);
    divider.focus();
    this.#dragStart = this.position;
    this.#grab = this.#sizeAt(event) - this.#primarySize();
    this.#host.requestUpdate();
  }

  #onPointerMove(event: PointerEvent): void {
    if (this.#dragStart !== undefined) {
      this.#resize(this.#sizeAt(event) - this.#grab);
    }
  }

  #endDrag(): void {
    const start = this.#dragStart;

    if (start === undefined) {
      return;
    }

    this.#dragStart = undefined;
    this.#host.requestUpdate();

    if (this.position !== start) {
      this.dispatchEvent(new Event('change'));
    }
  }

  #onKeyDown(event: KeyboardEvent): void {
    if (this.disabled || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const rtl = !this.#vertical && getComputedStyle(this).direction === 'rtl';
    const [back, forward] = this.#vertical ? ['ArrowUp', 'ArrowDown'] : rtl
      ? ['ArrowRight', 'ArrowLeft']
      : ['ArrowLeft', 'ArrowRight'];

    // Towards the end, the divider leaves the start pane more room.
    const towardsEnd = this.primary === 'start' ? 1 : -1;
    const em = Number.parseFloat(getComputedStyle(this).fontSize) || 16;
    const step = (event.shiftKey ? LARGE_KEY_STEP : KEY_STEP) * em;
    const size = this.#primarySize();

    const target = event.key === back
      ? size - step * towardsEnd
      : event.key === forward
      ? size + step * towardsEnd
      : event.key === 'Home'
      ? (towardsEnd === 1 ? 0 : this.#room())
      : event.key === 'End'
      ? (towardsEnd === 1 ? this.#room() : 0)
      : undefined;

    if (target === undefined) {
      return;
    }

    event.preventDefault();
    this.#change(() => this.#resize(target));
  }

  // A move in one step: `change` after its `input`.
  #change(move: () => void): void {
    const before = this.position;

    move();

    if (this.position !== before) {
      this.dispatchEvent(new Event('change'));
    }
  }

  // Back to where the app put the divider.
  #reset(): void {
    if (this.disabled || this.position === this.#given) {
      return;
    }

    this.#change(() => {
      this.position = this.#given;
      this.dispatchEvent(new Event('input'));
    });
  }

  #render(): VElement {
    const { position, primary, min, max, shown, label, disabled } = this;
    const text = createLocalizer(this.#host.i18n);
    const single = this.#single;
    const size = `clamp(${min === '' ? '0px' : min}, ${position}, ${max === '' ? '100%' : max})`;
    const tracks = primary === 'start' ? `${size} auto minmax(0, 1fr)` : `minmax(0, 1fr) auto ${size}`;

    const pane = (name: SplitPanelPane) => (
      <div key={name} class="pane" part="pane" data-pane={name} hidden={single && shown !== name}>
        <slot name={name} />
      </div>
    );

    return (
      <div
        class="layout"
        data-single={single ? '' : undefined}
        data-dragging={this.#dragStart === undefined ? undefined : ''}
        style={single ? '' : `grid-template-${this.#vertical ? 'rows' : 'columns'}: ${tracks}`}
      >
        {pane('start')}
        {!single && (
          <div
            key="divider"
            class="divider"
            part="divider"
            role="separator"
            // The line's direction, across the panes'.
            aria-orientation={this.#vertical ? 'horizontal' : 'vertical'}
            aria-label={label === '' ? text('splitPanelResize', null) : label}
            aria-valuemin={disabled ? undefined : '0'}
            aria-valuemax={disabled ? undefined : '100'}
            aria-valuenow={disabled ? undefined : String(this.#share)}
            tabindex={disabled ? undefined : '0'}
            onpointerdown={(event: PointerEvent) => this.#onPointerDown(event)}
            onpointermove={(event: PointerEvent) => this.#onPointerMove(event)}
            onpointerup={() => this.#endDrag()}
            onpointercancel={() => this.#endDrag()}
            onlostpointercapture={() => this.#endDrag()}
            onkeydown={(event: KeyboardEvent) => this.#onKeyDown(event)}
            ondblclick={() => this.#reset()}
          />
        )}
        {pane('end')}
        {this.singleBelow !== '' && (
          <div
            key="single-below"
            class="single-below"
            style={`${this.#vertical ? 'height' : 'width'}: ${this.singleBelow}`}
          />
        )}
      </div>
    );
  }
}
