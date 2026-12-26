import { observeTheme } from 'picoui/themes';

import kitCss from '../../../picoui-demo-apps/src/main/kit/kit.css?inline';
import organizerCss from '../../../picoui-demo-apps/src/main/organizer/app/organizer.css?inline';
import { OrganizerDemo } from '../../../picoui-demo-apps/src/main/organizer/app/organizer-demo.js';
import type { AppHost, AppManifest } from '../../src/main/apps.js';
import { calendarSourceOf } from './calendar-source.js';
import { cards } from './cards.js';
import { contactSourceOf } from './contact-source.js';
import { accountSourceOf, mailSourceOf } from './mail-source.js';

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
 * The organizer of picoui's demo apps (`packages/picoui-demo-apps`, a React app). Its mail is real: the user's
 * accounts in the tenant, their servers asked through the gateway (`mail-source.ts`). Its address books and its
 * calendars, with their events and tasks, are the user's own rows in the tenant (`contact-source.ts`,
 * `calendar-source.ts`). Its routes are in the URL's hash.
 */
class OrganizerApp extends OrganizerDemo {
  /** Set by the shell. */
  host: AppHost | null = null;

  #endTheme: (() => void) | undefined;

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

    if (this.host !== null) {
      this.mail = mailSourceOf(this.host);
      this.accounts = accountSourceOf(this.host);
      this.contacts = contactSourceOf(this.host);
      this.calendar = calendarSourceOf(this.host);
    }

    super.connectedCallback();
  }

  override disconnectedCallback() {
    this.#endTheme?.();
    super.disconnectedCallback();
  }
}
