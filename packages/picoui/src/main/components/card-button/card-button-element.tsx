/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/card-button/card-button-element.js';
import type { CardButtonNavigateDetail } from '../../index.js';
import { component, createHost } from '../shared/component.js';
import { initialsOf } from '../shared/initials.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { CardButtonElement };

const HEADING_ID = 'heading';
const DESCRIPTION_ID = 'description';
const END_ID = 'end';

// A block that fills its container (a grid's cell: the card buttons of a row are as high as the highest). The whole
// card button is one button: the icon, then the heading with what is at its end, the description below.
const cardButtonCss = /* css */ `
  :host {
    display: block;
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  .card-button {
    display: flex;
    align-items: flex-start;
    gap: 0.75em;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0.875em;
    border: 1px solid var(--ui-divider-color);
    border-radius: var(--ui-popup-border-radius);
    background: var(--ui-field-background-color);
    color: var(--ui-text-color);
    font: inherit;
    text-align: start;
    cursor: pointer;
    transition: border-color 120ms, box-shadow 120ms;

    &:hover:not(:disabled) {
      border-color: var(--ui-accent-color);
      box-shadow: 0 1px 4px rgb(0 0 0 / 8%);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }

    &:disabled {
      opacity: 0.55;
      cursor: default;
    }
  }

  /* The icon on a light ground of the accent; without one, the heading's initials in a frame. */
  .icon {
    display: grid;
    flex: none;
    place-items: center;
    width: 2.25em;
    height: 2.25em;
    border-radius: var(--ui-button-border-radius);
    background: color-mix(in srgb, var(--ui-accent-color) 11%, transparent);
    color: var(--ui-accent-color);

    &:not([data-filled]) {
      border: 1px solid var(--ui-divider-color);
      background: none;
      color: var(--ui-muted-text-color);
    }
  }

  .initials {
    font-size: var(--ui-small-font-size);
    font-weight: 650;
  }

  /* A picture as the icon has the icons' size; anything else (a framework's icon in its wrapper) brings its own. */
  ::slotted(svg[slot='icon']),
  ::slotted(img[slot='icon']) {
    width: 1.25em;
    height: 1.25em;
  }

  .text {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 0.125em;
    min-width: 0;
  }

  .line {
    display: flex;
    align-items: center;
    gap: 0.5em;
  }

  .heading {
    flex: 1 1 auto;
    min-width: 0;
    font-size: var(--ui-font-size);
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .end {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.25em;
  }

  .description {
    display: -webkit-box;
    overflow: hidden;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    line-height: 1.35;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  [hidden] {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .card-button {
      transition: none;
    }
  }
`;

// The slots whose look depends on whether they have content.
type SlotsFilled = { readonly icon: boolean; readonly end: boolean };

/**
 * A card button: a card that is one button, with an icon (the slot `icon`, else the heading's initials), a title
 * (`heading`) and a description of at most two lines (`description`); the slot `end` at the end of the title's
 * line, e.g. a badge.
 *
 * With an `href`, a click fires the cancelable `navigate` (`CardButtonNavigateDetail`, bubbling, composed): a router
 * cancels it and navigates itself; else the `href` is opened by script. Without one, a plain button.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-card-button heading="Members" description="Add people and set their roles." href="/members"></app-card-button>
 * ```
 */
class CardButtonElement extends component({
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    description: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    href: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
  styles: themedStyles(cardButtonCss),
  delegatesFocus: true,
  events: {
    navigate: {
      type: CustomEvent<CardButtonNavigateDetail>,
    },
  },
}) implements api.CardButtonElement {
  readonly #host = createHost(this, () => this.#render());

  // Whether the slots have content: at first by the element's children, then by the slots' changes.
  #filled: SlotsFilled | undefined;

  constructor() {
    super();

    // A disabled button does not stop a click on its slotted content: no click reaches the app then.
    this.addEventListener('click', (event) => {
      if (this.disabled) {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    }, { capture: true });
  }

  #slotChanged(name: keyof SlotsFilled, event: Event): void {
    const filled = (event.target as HTMLSlotElement).assignedNodes().length > 0;

    if (this.#filled !== undefined && filled !== this.#filled[name]) {
      this.#filled = { ...this.#filled, [name]: filled };
      this.#host.requestUpdate();
    }
  }

  // A button, not a link (no URL in the browser's status line): fires `navigate`; when nobody canceled it, the
  // page is opened by script.
  #go(): void {
    const href = this.href;

    if (href === '') {
      return;
    }

    const detail: CardButtonNavigateDetail = { href };

    if (this.dispatchEvent(new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true }))) {
      window.location.assign(href);
    }
  }

  #render(): VElement {
    const { heading, description, disabled } = this;
    const has = (slot: string) => [...this.children].some((child) => child.slot === slot);

    this.#filled ??= { icon: has('icon'), end: has('end') };

    const filled = this.#filled;
    const described = [description === '' ? '' : DESCRIPTION_ID, filled.end ? END_ID : ''].filter((id) => id !== '');

    // Named by the heading alone; the description and what is at the end describe it.
    return (
      <button
        class="card-button"
        part="card-button"
        type="button"
        disabled={disabled}
        aria-labelledby={heading === '' ? undefined : HEADING_ID}
        aria-describedby={described.length === 0 ? undefined : described.join(' ')}
        onclick={() => this.#go()}
      >
        <span class="icon" part="icon" data-filled={filled.icon ? '' : undefined} aria-hidden="true">
          <slot name="icon" onslotchange={(event: Event) => this.#slotChanged('icon', event)}>
            <span class="initials">{initialsOf(heading)}</span>
          </slot>
        </span>
        <span class="text">
          <span class="line">
            <span id={HEADING_ID} class="heading" part="heading">{heading}</span>
            <span id={END_ID} class="end" hidden={!filled.end}>
              <slot name="end" onslotchange={(event: Event) => this.#slotChanged('end', event)} />
            </span>
          </span>
          {description === ''
            ? null
            : <span id={DESCRIPTION_ID} class="description" part="description">{description}</span>}
        </span>
      </button>
    );
  }
}
