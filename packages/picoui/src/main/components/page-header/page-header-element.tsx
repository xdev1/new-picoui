/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { Fragment, h } from '../shared/vdom/vdom.js';

export { PageHeaderElement };

// One line: the title with its badges, the subtitle below it, the actions at the end; in a narrow header the actions
// wrap below the title. Not selectable, like the toolbars.
const pageHeaderCss = /* css */ `
  :host {
    display: block;
    font-size: var(--param-large-font-size);
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  .header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5em 1em;
    color: var(--param-text-color);
    -webkit-user-select: none;
    user-select: none;
  }

  .main {
    flex: 1 1 auto;
    min-width: 0;
  }

  .title-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25em 0.75em;
    min-height: 2em;
  }

  .heading {
    min-width: 0;
    margin: 0;
    font-size: calc(var(--param-large-font-size) * 1.25);
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .badges,
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6em;
    font-size: var(--param-font-size);
  }

  .actions {
    flex: none;
    min-height: 2.3em;
  }

  .subheading {
    margin: 0.15em 0 0;
    color: var(--param-muted-text-color);
    font-size: var(--param-font-size);
  }
`;

/**
 * The header of a page: its title (`heading`) with its badges after it (the slot `badges`, e.g. a status), its
 * subtitle below (`subheading`), and its actions at the end of the line (the slot `actions`, e.g. the buttons that
 * change a status). Each part only when given.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-page-header heading="Supervisory Board" subheading="Acme AG">
 *   <app-badge slot="badges" tone="success">Active</app-badge>
 *   <app-button slot="actions">Edit</app-button>
 * </app-page-header>
 * ```
 */
class PageHeaderElement extends component({
  description:
    'The header of a page: its title with its badges, its subtitle below, and its actions at the end of the line.',
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The page\'s title; `\'\'`: none.',
    },
    subheading: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'Below the title, muted; `\'\'`: none.',
    },
  },
  styles: themedStyles(pageHeaderCss),
  slots: {
    badges: 'After the title (e.g. a status, as badges).',
    actions: 'At the end of the line (e.g. buttons); in a narrow header below the title.',
  },
  parts: {
    header: 'The whole header.',
    heading: 'The title.',
    subheading: 'The subtitle.',
  },
}) {
  constructor() {
    super();
    createHost(this, () => this.#render());
  }

  #render(): VElement {
    // The title line, and the subtitle below it: each part only when given.
    const titles = (
      <>
        <div class="title-line">
          {this.heading === '' ? null : <h2 class="heading" part="heading">{this.heading}</h2>}
          <slot name="badges" class="badges" />
        </div>
        {this.subheading === '' ? null : <p class="subheading" part="subheading">{this.subheading}</p>}
      </>
    );

    return (
      <header class="header" part="header">
        <div class="main">{titles}</div>
        <slot name="actions" class="actions" />
      </header>
    );
  }
}
