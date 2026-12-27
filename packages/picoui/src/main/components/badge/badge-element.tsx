/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/badge/badge-element.js';
import type { BadgeAppearance, BadgeTone } from '../../index.js';
import { badgeCss, successColor, warningColor } from '../shared/badge-styles.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { BadgeElement };

const badgeTones = ['neutral', 'info', 'success', 'warning', 'danger'] as const satisfies readonly BadgeTone[];

const badgeAppearances = ['filled', 'tinted', 'outlined', 'dot'] as const satisfies readonly BadgeAppearance[];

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
    font-family: var(--ui-font-family);
    display: flex;
    align-items: center;
    gap: 0.35em;
    padding: 0 0.65em;
    font-size: var(--ui-small-font-size);
    line-height: 1.85em;
  }

  .badge[data-tone='neutral'] {
    background: var(--ui-active-background-color);
    color: var(--ui-text-color);
  }

  /* Tinted and outlined: the tone's color is the text's, which the tint and the line take. */
  .badge:is([data-appearance='tinted'], [data-appearance='outlined']) {
    color: var(--ui-accent-color);

    &[data-tone='danger'] {
      color: var(--ui-danger-color);
    }

    &[data-tone='warning'] {
      color: ${warningColor};
    }

    &[data-tone='success'] {
      color: ${successColor};
    }

    &[data-tone='neutral'] {
      color: var(--ui-text-color);
    }
  }

  .badge[data-appearance='tinted']:not([data-tone='neutral']) {
    background: color-mix(in srgb, currentColor 14%, transparent);
  }

  /* The line is a border (of whole device pixels at every zoom), taken off the padding and the line's height: the
     badge is as large as a filled one. */
  .badge[data-appearance='outlined'] {
    padding: 0 calc(0.65em - 1px);
    border: 1px solid currentColor;
    background: none;
    line-height: calc(1.85em - 2px);

    &[data-tone='neutral'] {
      border-color: var(--ui-border-color);
    }
  }

  /* A dot in the tone's color before plain text: no pill. */
  .badge[data-appearance='dot'] {
    padding: 0;
    background: none;
    color: var(--ui-text-color);

    &::before {
      flex: none;
      width: 0.6em;
      height: 0.6em;
      border-radius: 50%;
      background: var(--ui-accent-color);
      content: '';
    }

    &[data-tone='danger']::before {
      background: var(--ui-danger-color);
    }

    &[data-tone='warning']::before {
      background: ${warningColor};
    }

    &[data-tone='success']::before {
      background: ${successColor};
    }

    &[data-tone='neutral']::before {
      background: var(--ui-muted-text-color);
    }
  }
`;

/**
 * A badge: a short text in a pill, e.g. a status, in the color of its `tone`; its `appearance` is how the tone shows
 * (a filled pill, a tinted one, an outlined one, a dot before the text). Only a display: no click, no button to
 * remove it. The text says what the color means, so nothing depends on the color alone.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-badge tone="success">Active</app-badge>
 * ```
 */
class BadgeElement extends component({
  props: {
    tone: {
      type: String,
      default: 'neutral' as BadgeTone,
      check: (value) => badgeTones.includes(value),
      attr: { reflected: true },
    },
    appearance: {
      type: String,
      default: 'filled' as BadgeAppearance,
      check: (value) => badgeAppearances.includes(value),
      attr: { reflected: true },
    },
  },
  styles: themedStyles(badgeElementCss),
}) implements api.BadgeElement {
  constructor() {
    super();
    createHost(this, () => this.#render());
  }

  #render(): VElement {
    return (
      <span class="badge" part="badge" data-tone={this.tone} data-appearance={this.appearance}>
        <slot />
      </span>
    );
  }
}
