import type * as api from '../../api/elements/popover/popover-element.js';
import { component, createHost } from '../shared/component.js';
import { noteOpenPopover } from '../shared/open-popovers.js';
import { themedStyles } from '../shared/stylesheet.js';

export { PopoverElement };

// The attributes the popover gives its trigger: that it opens a dialog, and whether that one is open.
const HAS_POPUP = 'aria-haspopup';
const EXPANDED = 'aria-expanded';

// The element adds no box of its own: its trigger keeps its layout. The surface is a popover in the top layer, at
// the trigger (its implicit anchor: the popover is shown with the trigger as its source): below it, from its start
// edge, on the other sides where there is no room.
const popoverCss = /* css */ `
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  .popover {
    position: fixed;
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
    position-visibility: anchors-visible;
    inset: auto;
    box-sizing: border-box;
    max-width: calc(100vw - 1em);
    max-height: calc(100dvh - 1em);
    margin: 0.25em 0;
    padding: 1em;
    border: 1px solid var(--ui-divider-color);
    border-radius: var(--ui-popup-border-radius);
    background-color: var(--ui-background-color);
    color: var(--ui-text-color);
    box-shadow: var(--ui-popup-box-shadow);
    font-family: var(--ui-font-family);
    font-size: var(--ui-large-font-size);
    overflow: auto;
    overscroll-behavior: none;
  }
`;

/**
 * A popover: a surface with content of the app's (the slot `content`: a few fields, a text with a link) at its
 * content's first element, the trigger. A click on the trigger opens and closes it; Escape and a press outside close
 * it; the app closes it from its content by `open`.
 *
 * The app registers it under a tag of its choice; its theme comes from the nearest `AppRootElement`:
 * ```html
 * <app-popover label="Filters">
 *   <app-button type="button">Filters</app-button>
 *   <div slot="content">…</div>
 * </app-popover>
 * ```
 */
class PopoverElement extends component({
  props: {
    open: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: themedStyles(popoverCss),
  events: {
    toggle: {
      type: Event,
    },
  },
}) implements api.PopoverElement {
  readonly #host = createHost(this);

  readonly #surface: HTMLDivElement;

  // Whether the popover was open when the pointer went down on the trigger: that click closes it then, also where
  // the press itself closed it already (a browser that takes the trigger for "outside").
  #pressedOpen: boolean | undefined;

  // What the popover set on its trigger, to take it back.
  #marked: { trigger: Element; attributes: readonly string[] } | undefined;

  constructor() {
    super();

    const trigger = document.createElement('slot');
    const content = document.createElement('slot');

    content.name = 'content';

    this.#surface = document.createElement('div');
    this.#surface.className = 'popover';
    this.#surface.setAttribute('part', 'popover');
    this.#surface.setAttribute('popover', 'auto');
    this.#surface.setAttribute('role', 'dialog');
    this.#surface.append(content);

    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(trigger, this.#surface);

    trigger.addEventListener('slotchange', () => this.#mark());

    // The browser closes it too (Escape, a press outside, another popover): `open` follows at once, the event
    // once it is done.
    this.#surface.addEventListener('beforetoggle', (event) => {
      this.open = (event as ToggleEvent).newState === 'open';
    });

    this.#surface.addEventListener('toggle', (event) => {
      // The browser's own event stays inside: the host fires its `toggle` itself.
      event.stopPropagation();
      this.#mark();
      this.dispatchEvent(new Event('toggle'));
    });

    this.addEventListener('pointerdown', (event) => {
      this.#pressedOpen = this.#onTrigger(event) ? this.#isShown() : undefined;
    });

    this.addEventListener('click', (event) => {
      const wasOpen = this.#pressedOpen ?? this.#isShown();

      this.#pressedOpen = undefined;

      if (this.#onTrigger(event)) {
        this.open = !wasOpen;
      }
    });

    this.#host.addController({
      hostConnected: () => this.#mark(),
      hostDisconnected: () => {
        this.#hide();
        this.#unmark();
      },
      hostUpdate: () => {
        if (this.label === '') {
          this.#surface.removeAttribute('aria-label');
        } else {
          this.#surface.setAttribute('aria-label', this.label);
        }

        if (this.open) {
          this.#show();
        } else {
          this.#hide();
        }

        this.#mark();
      },
    });
  }

  // The trigger: the first element of its content that is not the popover's content; through elements without a
  // box (a tooltip around the button), which nothing can be placed at.
  #trigger(): Element | null {
    let trigger = [...this.children].find((child) => child.slot === '') ?? null;

    while (trigger?.firstElementChild != null && getComputedStyle(trigger).display === 'contents') {
      trigger = trigger.firstElementChild;
    }

    return trigger;
  }

  // Whether an event comes from the trigger (not from the popover's content).
  #onTrigger(event: Event): boolean {
    const trigger = this.#trigger();

    return trigger !== null && event.composedPath().includes(trigger);
  }

  #isShown(): boolean {
    return 'showPopover' in this.#surface && this.#surface.matches(':popover-open');
  }

  #show(): void {
    const trigger = this.#trigger();

    if (!this.isConnected || trigger === null || !('showPopover' in this.#surface) || this.#isShown()) {
      return;
    }

    // The trigger as its source: the popover's anchor, and its content next in the Tab order.
    this.#surface.showPopover({ source: trigger as HTMLElement });
    noteOpenPopover(this.#surface);
  }

  #hide(): void {
    if (this.#isShown()) {
      this.#surface.hidePopover();
    }
  }

  // Tells assistive tech at the trigger that it opens a dialog, and whether that one is open; never over the app's
  // own attributes.
  #mark(): void {
    const trigger = this.isConnected ? this.#trigger() : null;

    if (this.#marked?.trigger !== trigger) {
      this.#unmark();

      if (trigger !== null) {
        const attributes = [HAS_POPUP, EXPANDED].filter((attribute) => !trigger.hasAttribute(attribute));

        this.#marked = { trigger, attributes };
      }
    }

    if (this.#marked?.attributes.includes(HAS_POPUP) === true) {
      this.#marked.trigger.setAttribute(HAS_POPUP, 'dialog');
    }

    if (this.#marked?.attributes.includes(EXPANDED) === true) {
      this.#marked.trigger.setAttribute(EXPANDED, String(this.#isShown()));
    }
  }

  #unmark(): void {
    const marked = this.#marked;

    this.#marked = undefined;

    for (const attribute of marked?.attributes ?? []) {
      marked?.trigger.removeAttribute(attribute);
    }
  }
}
