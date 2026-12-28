/** @jsxRuntime classic */
/** @jsx h */
import { BadgeElement, LinkElement } from 'picoui';
import type { VElement, VNode } from 'picoui/internal';
import { component, createHost, createRegistry, css, h } from 'picoui/internal';

import type { ValuePart } from './value-content.js';

export { ValueElement };

const linkTag = createRegistry('app-kit-link', () => class extends LinkElement {});
const badgeTag = createRegistry('app-kit-badge', () => class extends BadgeElement {});

/**
 * A value that is more than a plain text: its links, its badges, a text with its lines (`parts`, see
 * `valueContentOf()`). Inline, in the text's look around it. A link within the app is one to its hash, which the
 * router follows.
 */
class ValueElement extends component({
  props: {
    parts: {
      type: Array,
      default: [] as readonly ValuePart[],
    },
  },
  styles: css`
    :host {
      white-space: pre-line;
    }

    .muted {
      color: var(--ui-muted-text-color);
      font-weight: normal;
    }
  `,
}) {
  constructor() {
    super();
    createHost(this, () => this.#render());
  }

  #render(): VElement {
    return <span>{this.parts.map(partOf)}</span>;
  }
}

function partOf({ text, href, external = false, tone, muted = false }: ValuePart): VNode {
  if (href !== undefined) {
    return h(linkTag(), { href, target: external ? '_blank' : '', rel: external ? 'noreferrer' : '' }, text);
  }

  if (muted) {
    return <span class="muted">{text}</span>;
  }

  return tone === undefined ? text : h(badgeTag(), { tone }, text);
}
