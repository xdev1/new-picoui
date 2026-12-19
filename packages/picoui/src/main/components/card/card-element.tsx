/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/card-element.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { CardElement };

// A block as wide as its container. The content has the host's text size; the header and the footer keep the card's
// padding, the footer below a line.
const cardCss = /* css */ `
  :host {
    display: block;
    font-size: var(--param-large-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  .card {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    height: 100%;
    border: 1px solid var(--param-divider-color);
    border-radius: var(--param-popup-border-radius);
    background: var(--param-background-color);
    color: var(--param-text-color);
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5em;
    min-height: 1.75em;
    padding: 0.75em 1em 0;
  }

  .heading {
    min-width: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5em;
    margin-inline-start: auto;
  }

  .body {
    flex: 1 1 auto;
    min-width: 0;
    padding: 1em;
  }

  .footer {
    padding: 0.75em 1em;
    border-top: 1px solid var(--param-divider-color);
  }

  [hidden] {
    display: none;
  }
`;

/**
 * A card: a surface with a frame for content that belongs together. Its content is the default slot; above it a
 * header with the card's heading (`heading`) and its actions at the end (the slot `actions`), below it a footer
 * after a line (the slot `footer`); the header and the footer only when they have something. With a heading, a
 * group for assistive tech, named by it.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-card heading="Next meetings">…</app-card>
 * ```
 */
class CardElement extends component({
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: themedStyles(cardCss),
}) implements api.CardElement {
  readonly #host = createHost(this, () => this.#render());

  readonly #internals = this.attachInternals();

  // Whether the slots `actions` and `footer` have content: their room only then.
  #filled = { actions: false, footer: false };

  #slotChanged(name: 'actions' | 'footer', event: Event): void {
    const filled = (event.target as HTMLSlotElement).assignedNodes().length > 0;

    if (filled !== this.#filled[name]) {
      this.#filled = { ...this.#filled, [name]: filled };
      this.#host.requestUpdate();
    }
  }

  #render(): VElement {
    const heading = this.heading;

    // A group only with a name: a card without a heading is only a look.
    this.#internals.role = heading === '' ? null : 'group';
    this.#internals.ariaLabel = heading === '' ? null : heading;

    return (
      <div class="card" part="card">
        <div class="header" part="header" hidden={heading === '' && !this.#filled.actions}>
          {heading === '' ? null : <span class="heading" part="heading">{heading}</span>}
          <span class="actions">
            <slot name="actions" onslotchange={(event: Event) => this.#slotChanged('actions', event)} />
          </span>
        </div>
        <div class="body" part="body">
          <slot />
        </div>
        <div class="footer" part="footer" hidden={!this.#filled.footer}>
          <slot name="footer" onslotchange={(event: Event) => this.#slotChanged('footer', event)} />
        </div>
      </div>
    );
  }
}
