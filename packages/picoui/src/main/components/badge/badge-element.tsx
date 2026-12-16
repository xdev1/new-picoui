/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { BadgeTone } from '../../index.js';
import { badgeCss } from '../shared/badge-styles.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import { constant } from '../shared/utils.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { BadgeElement };

const badgeTones = constant(
  ['neutral', 'info', 'success', 'warning', 'danger'] as const satisfies readonly BadgeTone[],
);

const badgeElementCss = /* css */ `
  :host {
    display: inline-block;
    vertical-align: middle;
  }

  :host([hidden]) {
    display: none;
  }

  ${badgeCss}

  .badge {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0 0.5rem;
    font-size: var(--param-small-font-size);
    line-height: 1.375rem;
  }

  .badge[data-tone='neutral'] {
    background: var(--param-active-background-color);
    color: var(--param-text-color);
  }
`;

/**
 * A badge: a short text in a pill, e.g. a status, in the color of its `tone`. Only a display: no click, no button to
 * remove it. The text says what the color means, so nothing depends on the color alone.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-badge tone="success">Active</app-badge>
 * ```
 */
class BadgeElement extends component({
  description: 'A short text in a pill, e.g. a status, in the color of its tone.',
  props: {
    tone: {
      type: String,
      default: 'neutral' as BadgeTone,
      check: (value) => badgeTones.includes(value),
      attr: { reflected: true },
      description: 'What the color says.',
    },
  },
  styles: themedStyles(badgeElementCss),
  slots: {
    '': 'The badge\'s content: a short text, icons.',
  },
  parts: {
    badge: 'The pill.',
  },
}) {
  constructor() {
    super();
    createHost(this, () => this.#render());
  }

  #render(): VElement {
    return (
      <span class="badge" part="badge" data-tone={this.tone}>
        <slot />
      </span>
    );
  }
}
