import type * as api from '../../api/elements/tooltip-element.js';
import { component, createHost } from '../shared/component.js';
import { hasOpenPopup } from '../shared/elements.js';
import { themedStyles } from '../shared/stylesheet.js';

export { TooltipElement };

// The tooltip shows after the pointer rested this long on its trigger (ms).
const SHOW_DELAY = 300;

// The attributes the tooltip's text is given to its trigger as: its name, or its description.
const NAME = 'aria-label';
const DESCRIPTION = 'aria-description';

// The element adds no box of its own: its trigger keeps its layout. The popup is in the top layer, placed by CSS
// anchor positioning at the trigger (the anchor's name is the shadow tree's own): centered above it, below where
// there is no room. Its gap to the trigger is its own transparent padding, so the pointer gets from the trigger onto
// the text without leaving the tooltip.
const tooltipCss = /* css */ `
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  ::slotted(*) {
    anchor-name: --tooltip-trigger;
  }

  .popup {
    position-anchor: --tooltip-trigger;
    position-area: block-start;
    position-try-fallbacks: flip-block;
    position-visibility: anchors-visible;
    inset: auto;
    box-sizing: border-box;
    max-width: min(20em, 100vw);
    margin: 0;
    padding: 0.375em 0.25em;
    border: 0;
    background: none;
    overflow: visible;
    font-family: var(--param-font-family);
    font-size: var(--param-large-font-size);
  }

  .tooltip {
    padding: 0.25em 0.6em;
    border-radius: var(--param-border-radius);
    background-color: var(--param-text-color);
    color: var(--param-background-color);
    font-size: var(--param-small-font-size);
    line-height: 1.4;
    /* A line break of the text is one of the tooltip. */
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
`;

/**
 * A tooltip: a short text about its content, the trigger (a button, a link, a field), shown while the pointer rests
 * on the trigger or the keyboard's focus is on it. Escape, a press or leaving hides it. The text is also the
 * trigger's name for assistive tech where it has none (an icon-only button), else its description.
 *
 * The app registers it under a tag of its choice; its theme comes from the nearest `AppRootElement`:
 * ```html
 * <app-tooltip text="Delete"><app-button>…</app-button></app-tooltip>
 * ```
 */
class TooltipElement extends component({
  props: {
    text: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: themedStyles(tooltipCss),
}) implements api.TooltipElement {
  readonly #host = createHost(this);

  readonly #popup: HTMLDivElement;

  readonly #box: HTMLDivElement;

  #timer: ReturnType<typeof setTimeout> | undefined;

  #shown = false;

  // What the tooltip set on its trigger, to take it back.
  #described: { trigger: Element; attribute: string; text: string } | undefined;

  constructor() {
    super();

    const slot = document.createElement('slot');

    this.#popup = document.createElement('div');
    this.#popup.className = 'popup';
    this.#popup.setAttribute('popover', 'manual');
    // Assistive tech has the text from the trigger.
    this.#popup.setAttribute('aria-hidden', 'true');

    this.#box = document.createElement('div');
    this.#box.className = 'tooltip';
    this.#box.setAttribute('part', 'tooltip');
    this.#popup.append(this.#box);

    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(slot, this.#popup);

    slot.addEventListener('slotchange', () => this.#describe());

    this.addEventListener('pointerover', (event) => this.#onPointerOver(event));
    this.addEventListener('pointerout', (event) => this.#onLeave(event));
    this.addEventListener('pointerdown', () => this.#hide());
    this.addEventListener('focusin', (event) => this.#onFocusIn(event));
    this.addEventListener('focusout', (event) => this.#onLeave(event));

    // Escape hides it, and so does a key or a click that opened the trigger's popup (a menu button's menu).
    this.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' || this.#hasOpenPopup()) {
        this.#hide();
      }
    });

    this.addEventListener('click', () => {
      if (this.#hasOpenPopup()) {
        this.#hide();
      }
    });

    this.#host.addController({
      hostConnected: () => this.#describe(),
      hostDisconnected: () => {
        this.#hide();
        this.#undescribe();
      },
      hostUpdate: () => {
        this.#box.textContent = this.text;
        this.#describe();

        if (this.text === '') {
          this.#hide();
        }
      },
    });
  }

  // The trigger: the first element of its content.
  #trigger(): Element | null {
    return this.firstElementChild;
  }

  // Not while the trigger shows a popup of its own.
  #hasOpenPopup(): boolean {
    const trigger = this.#trigger();

    return trigger !== null && hasOpenPopup(trigger);
  }

  // A touch has no hover: no tooltip.
  #onPointerOver(event: PointerEvent): void {
    if (event.pointerType === 'touch' || this.#shown || this.#timer !== undefined) {
      return;
    }

    this.#timer = setTimeout(() => this.#show(), SHOW_DELAY);
  }

  // The keyboard's focus shows the tooltip at once; a click's focus does not.
  #onFocusIn(event: FocusEvent): void {
    const target = event.composedPath()[0];

    if (target instanceof Element && target.matches(':focus-visible')) {
      this.#show();
    }
  }

  // The pointer or the focus left the trigger and the tooltip; from one to the other, it stays.
  #onLeave(event: PointerEvent | FocusEvent): void {
    const next = event.relatedTarget;

    if (!(next instanceof Node && this.contains(next))) {
      this.#hide();
    }
  }

  #show(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;

    if (this.#shown || this.text === '' || this.#trigger() === null || !this.isConnected || this.#hasOpenPopup()) {
      return;
    }

    this.#popup.showPopover();
    this.#shown = true;
  }

  #hide(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;

    if (this.#shown) {
      this.#popup.hidePopover();
      this.#shown = false;
    }
  }

  // The text as the trigger's name where it has none, else as its description; never over the app's own. In one
  // line: a line break is a space there.
  #describe(): void {
    const trigger = this.isConnected ? this.#trigger() : null;
    const text = this.text.replace(/\s*\n\s*/g, ' ').trim();
    const described = this.#described;

    if (described !== undefined && described.trigger === trigger && described.text === text) {
      return;
    }

    this.#undescribe();

    if (trigger === null || text === '') {
      return;
    }

    const named = trigger.hasAttribute(NAME)
      || trigger.hasAttribute('aria-labelledby')
      || (trigger.textContent ?? '').trim() !== '';
    const attribute = named ? DESCRIPTION : NAME;

    if (!trigger.hasAttribute(attribute) && trigger.getAttribute(NAME) !== text) {
      trigger.setAttribute(attribute, text);
      this.#described = { trigger, attribute, text };
    }
  }

  #undescribe(): void {
    const described = this.#described;

    this.#described = undefined;

    if (described?.trigger.getAttribute(described.attribute) === described?.text) {
      described?.trigger.removeAttribute(described.attribute);
    }
  }
}
