/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/link-element.js';
import type { LinkNavigateDetail } from '../../index.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { LinkElement };

// The look of a link, the same for the element's own `<a>` and for one in its content. Underlined: a link in a text
// must not differ from it by its color alone.
const linkRules = /* css */ `
  color: var(--param-accent-color);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
  border-radius: 2px;
  cursor: pointer;
`;

const hoverRules = /* css */ `
  text-decoration-thickness: 2px;
`;

const activeRules = /* css */ `
  color: color-mix(in srgb, var(--param-accent-color) 80%, var(--param-text-color));
`;

const focusRules = /* css */ `
  outline: 2px solid var(--param-accent-color);
  outline-offset: 2px;
`;

// No font size of its own: a link has the size of the text around it.
const linkCss = /* css */ `
  :host {
    display: inline;
  }

  :host([hidden]) {
    display: none;
  }

  .link {
    ${linkRules}

    &:hover {
      ${hoverRules}
    }

    &:active {
      ${activeRules}
    }

    &:focus-visible {
      ${focusRules}
    }
  }

  ::slotted(a) {
    ${linkRules}
  }

  ::slotted(a:hover) {
    ${hoverRules}
  }

  ::slotted(a:active) {
    ${activeRules}
  }

  ::slotted(a:focus-visible) {
    ${focusRules}
  }
`;

/**
 * A link in the theme's look, inline, in the size of the text around it. With an `href` the link is the element's
 * own `<a>` (`target`, `rel`); without one the element only gives the `<a>` in its content the look (the app's own,
 * e.g. a router's link component).
 *
 * A plain click on its own link (no modifier key, no `target`) fires the cancelable `navigate`
 * (`LinkNavigateDetail`, bubbling, composed): a router cancels it and navigates itself; else the browser follows
 * the link.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-link href="/boards/b1">Board 1</app-link>
 * ```
 */
class LinkElement extends component({
  props: {
    href: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    target: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    rel: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: themedStyles(linkCss),
  events: {
    navigate: {
      type: CustomEvent<LinkNavigateDetail>,
    },
  },
  delegatesFocus: true,
}) implements api.LinkElement {
  // Whether the warning about a link in a link was given: once per element.
  #warned = false;

  constructor() {
    super();
    createHost(this, () => this.#render());
  }

  // A click the browser would follow in this tab: a router may take it.
  #click(event: MouseEvent): void {
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    const here = this.target === '' || this.target === '_self';

    if (!plain || !here || event.defaultPrevented) {
      return;
    }

    const detail: LinkNavigateDetail = { href: this.href };

    if (!this.dispatchEvent(new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true }))) {
      event.preventDefault();
    }
  }

  // With an `href` the content is the link's text: an `<a>` there would be a link in a link.
  #checkContent(): void {
    if (!this.#warned && this.href !== '' && this.querySelector(':scope > a') !== null) {
      this.#warned = true;
      console.warn('A link with an href must not have an <a> in its content: leave out one of the two.', this);
    }
  }

  #render(): VElement {
    this.#checkContent();

    if (this.href === '') {
      return <slot />;
    }

    return (
      <a
        class="link"
        part="link"
        href={this.href}
        target={this.target === '' ? undefined : this.target}
        rel={this.rel === '' ? undefined : this.rel}
        onclick={(event: MouseEvent) => this.#click(event)}
      >
        <slot onslotchange={() => this.#checkContent()} />
      </a>
    );
  }
}
