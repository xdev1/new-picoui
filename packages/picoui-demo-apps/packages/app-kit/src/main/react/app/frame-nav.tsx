import type { ReactElement } from 'react';
import { useState } from 'react';

import type { AppFrameNav } from 'picoui/react';
import { MenuButton } from 'picoui/react';

import type { KitTexts } from '../../texts/texts.js';
import { SettingsIcon } from '../shared/icons.js';

export { FrameNavMenu, useFrameNav };

// A rail at first: an app may be shown in a page with a navigation of its own around it.
const DEFAULT_NAV = 'rail';

// Every way the app frame shows the modules, in the menu's order.
const navs = {
  tabs: 'navTabs',
  tree: 'navTree',
  rail: 'navRail',
  auto: 'navAuto',
} as const satisfies Record<AppFrameNav, string>;

/** Where the app frame shows the modules: the user's choice, kept per browser and app (`localStorage`). */
function useFrameNav(app: string): readonly [AppFrameNav, (nav: AppFrameNav) => void] {
  const key = `app-kit:${app}:navigation`;
  const [nav, setNav] = useState(() => storedNav(key));

  const choose = (chosen: AppFrameNav) => {
    setNav(chosen);

    try {
      localStorage.setItem(key, chosen);
    } catch {
      // Not stored: until the page is left.
    }
  };

  return [nav, choose];
}

function storedNav(key: string): AppFrameNav {
  try {
    const stored = localStorage.getItem(key);

    return stored !== null && stored in navs ? (stored as AppFrameNav) : DEFAULT_NAV;
  } catch {
    return DEFAULT_NAV;
  }
}

type FrameNavMenuProps = {
  nav: AppFrameNav;
  onChange: (nav: AppFrameNav) => void;
  texts: KitTexts;
};

/** The menu at the end of the frame's header: where the modules show. */
function FrameNavMenu({ nav, onChange, texts }: FrameNavMenuProps): ReactElement {
  return (
    <MenuButton
      variant="subtle"
      placement="bottom-end"
      chevronless
      aria-label={texts.kit('settings')}
      items={[
        {
          label: texts.kit('navigation'),
          items: Object.entries(navs).map(([each, key]) => ({
            kind: 'radio',
            label: texts.kit(key),
            checked: each === nav,
            onSelect: () => onChange(each as AppFrameNav),
          })),
        },
      ]}
    >
      <SettingsIcon />
    </MenuButton>
  );
}
