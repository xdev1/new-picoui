import { useState } from 'react';

import type { AppFrameNav } from 'picoui/react';

export { frameNavs, useFrameNav };

const STORAGE_KEY = 'board-manager:navigation';
const DEFAULT_NAV = 'rail-minimal';

// Every way the app frame shows the modules, in the settings' order.
const frameNavs = ['tabs', 'tree', 'rail', 'rail-minimal', 'auto'] as const satisfies readonly AppFrameNav[];

/** Where the app frame shows the modules: the user's choice, kept per browser (`localStorage`). */
function useFrameNav(): [AppFrameNav, (nav: AppFrameNav) => void] {
  const [nav, setNav] = useState(storedNav);

  const choose = (chosen: AppFrameNav) => {
    setNav(chosen);

    try {
      localStorage.setItem(STORAGE_KEY, chosen);
    } catch {
      // Not stored: until the page is left only.
    }
  };

  return [nav, choose];
}

function storedNav(): AppFrameNav {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    return frameNavs.find((nav) => nav === stored) ?? DEFAULT_NAV;
  } catch {
    return DEFAULT_NAV;
  }
}
