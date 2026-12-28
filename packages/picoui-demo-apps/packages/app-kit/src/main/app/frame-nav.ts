import type { AppFrameNav, MenuSection } from 'picoui';

import type { Watch } from '../data/data-cache.js';
import type { KitTexts } from '../texts/texts.js';

export type { FrameNav };
export { createFrameNav, frameNavMenu };

/** Where the app frame shows the modules: the user's choice. */
type FrameNav = Watch<AppFrameNav> & { choose(nav: AppFrameNav): void };

// A rail at first: an app may be shown in a page with a navigation of its own around it.
const DEFAULT_NAV = 'rail';

// Every way the app frame shows the modules, in the menu's order.
const navs = {
  tabs: 'navTabs',
  tree: 'navTree',
  rail: 'navRail',
  auto: 'navAuto',
} as const satisfies Record<AppFrameNav, string>;

/** The user's choice, kept per browser and app (`localStorage`). */
function createFrameNav(app: string): FrameNav {
  const key = `app-kit:${app}:navigation`;
  const listeners = new Set<() => void>();
  let nav = storedNav(key);

  return {
    state: () => nav,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    choose: (chosen) => {
      nav = chosen;

      try {
        localStorage.setItem(key, chosen);
      } catch {
        // Not stored: until the page is left.
      }

      listeners.forEach((listener) => listener());
    },
  };
}

function storedNav(key: string): AppFrameNav {
  try {
    const stored = localStorage.getItem(key);

    return stored !== null && stored in navs ? (stored as AppFrameNav) : DEFAULT_NAV;
  } catch {
    return DEFAULT_NAV;
  }
}

/** The choice as a menu's section. */
const frameNavMenu = (texts: KitTexts, nav: AppFrameNav, choose: (nav: AppFrameNav) => void): MenuSection => ({
  label: texts.kit('navigation'),
  items: Object.entries(navs).map(([each, key]) => ({
    kind: 'radio',
    label: texts.kit(key),
    checked: each === nav,
    onSelect: () => choose(each as AppFrameNav),
  })),
});
