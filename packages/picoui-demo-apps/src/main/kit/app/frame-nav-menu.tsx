import type { ReactElement, ReactNode } from 'react';

import type { AppFrameNav } from 'picoui/react';
import { MenuButton } from 'picoui/react';

import { frameNavs } from './use-frame-nav.js';

export type { FrameNavMenuProps, FrameNavTexts };
export { FrameNavMenu };

/** The texts of the menu; English without them. */
type FrameNavTexts = {
  settings: string;
  navigation: string;
  navs: Readonly<Record<AppFrameNav, string>>;
};

type FrameNavMenuProps = {
  nav: AppFrameNav;
  onChange: (nav: AppFrameNav) => void;
  /** The button's icon. */
  icon: ReactNode;
  texts?: FrameNavTexts;
};

const englishTexts: FrameNavTexts = {
  settings: 'Settings',
  navigation: 'Navigation',
  navs: {
    tabs: 'Tabs',
    tree: 'Sidebar',
    rail: 'Icon rail',
    'rail-minimal': 'Icon rail, minimal',
    auto: 'By the width',
  },
};

/** The menu at the end of the app frame's header: where the frame shows the modules (`useFrameNav()`). */
function FrameNavMenu({ nav, onChange, icon, texts = englishTexts }: FrameNavMenuProps): ReactElement {
  return (
    <MenuButton
      variant="subtle"
      placement="bottom-end"
      chevronless
      aria-label={texts.settings}
      items={[
        {
          label: texts.navigation,
          items: frameNavs.map((each) => ({
            kind: 'radio',
            label: texts.navs[each],
            checked: each === nav,
            onSelect: () => onChange(each),
          })),
        },
      ]}
    >
      {icon}
    </MenuButton>
  );
}
