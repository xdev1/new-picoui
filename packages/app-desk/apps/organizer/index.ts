import { observeTheme } from 'picoui/themes';

import kitCss from '../../../picoui-demo-apps/src/main/kit/kit.css?inline';
import organizerCss from '../../../picoui-demo-apps/src/main/organizer/app/organizer.css?inline';
import { OrganizerDemo } from '../../../picoui-demo-apps/src/main/organizer/app/organizer-demo.js';
import type { AppHost, AppManifest } from '../../src/main/apps.js';
import { cards } from './cards.js';
import { sourcesOf } from './ports.js';

export { cards, manifest, OrganizerApp as element };

const manifest: AppManifest = {
  id: 'organizer',
  name: 'Organizer',
  description: 'Mail of your own accounts, address books, calendars and tasks.',
  icon: `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" `
        + `stroke-linecap="round" stroke-linejoin="round"><path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 `
        + `2H5a2 2 0 0 1-2-2zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M12 12v.01M3 13a20 20 0 0 0 18 0"/></svg>`,
    )
  }")`,
};

/** The theme's values the organizer's CSS reads as custom properties of the page, which the explorer gives it. */
const themeProperties = {
  '--ui-text-color': 'textColor',
  '--ui-muted-text-color': 'mutedTextColor',
  '--ui-divider-color': 'dividerColor',
  '--ui-accent-color': 'accentColor',
  '--ui-danger-color': 'dangerColor',
  '--ui-font-size': 'fontSize',
  '--ui-small-font-size': 'smallFontSize',
  '--ui-large-font-size': 'largeFontSize',
  '--ui-popup-border-radius': 'popupBorderRadius',
} as const;

/**
 * The organizer's stylesheets. It is a light DOM element that styles itself through the page; here it is in the
 * shell's shadow tree, which the page's styles do not reach.
 */
let styles: CSSStyleSheet | undefined;

/**
 * The organizer of picoui's demo apps (`packages/picoui-demo-apps`, a React app), with its sources of the backend
 * the app runs on (`ports.ts`). Its routes are in the URL's hash.
 */
class OrganizerApp extends OrganizerDemo {
  /** Set by the shell. */
  host: AppHost | null = null;

  #endTheme: (() => void) | undefined;

  /**
   * Names the organizer's sidebars as the shell's part `desk-sidebar`, for the look the shell gives every
   * sidebar: its `organizer__side`, and on a page without one (the accounts) the list of its list with its
   * detail. Here, not in the organizer: it knows nothing of App Desk. React renders them, and leaves an attribute
   * alone that it did not set.
   */
  readonly #sidebars = new MutationObserver(() => {
    for (const side of this.querySelectorAll('.organizer__side:not([part])')) {
      side.setAttribute('part', 'desk-sidebar');
    }

    for (const list of this.querySelectorAll('.organizer__body > .organizer__list-detail:first-child')) {
      if (!list.hasAttribute('exportparts')) {
        list.setAttribute('exportparts', 'list: desk-sidebar, divider: desk-sidebar-line');
      }
    }
  });

  /** Counts the times the element was connected: sources that arrive for an earlier time are left alone. */
  #connections = 0;

  override connectedCallback() {
    this.#endTheme = observeTheme(this, (theme) => {
      for (const [property, key] of Object.entries(themeProperties)) {
        this.style.setProperty(property, theme[key]);
      }
    });

    const root = this.getRootNode();

    if (root instanceof ShadowRoot) {
      styles ??= new CSSStyleSheet();
      styles.replaceSync(`${kitCss}\n${organizerCss}`);

      if (!root.adoptedStyleSheets.includes(styles)) {
        root.adoptedStyleSheets.push(styles);
      }
    }

    this.close = this.host?.close ?? null;
    this.#sidebars.observe(this, { childList: true, subtree: true });

    void this.#start(++this.#connections);
  }

  /** The app starts once its sources are there: their adapter is loaded first. */
  async #start(connection: number) {
    if (this.host !== null) {
      const sources = await sourcesOf(this.host);

      // Disconnected, or connected again, meanwhile.
      if (connection !== this.#connections) {
        return;
      }

      Object.assign(this, sources);
    }

    super.connectedCallback();
  }

  override disconnectedCallback() {
    this.#connections += 1;
    this.#endTheme?.();
    this.#sidebars.disconnect();
    super.disconnectedCallback();
  }
}
