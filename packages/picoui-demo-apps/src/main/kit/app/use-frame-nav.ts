import { useState } from 'react';

import type { AppFrameNav } from 'picoui/react';

export { frameNavs, useFrameNav };

const DEFAULT_NAV = 'rail';

// Every way the app frame shows the modules, in the settings' order.
const frameNavs = ['tabs', 'tree', 'rail', 'rail-minimal', 'auto'] as const satisfies readonly AppFrameNav[];

/**
 * Where the app frame shows the modules: a rail of their icons at first, then the user's choice, kept per browser
 * (`localStorage`) under `storageKey`.
 */
function useFrameNav(storageKey: string): [AppFrameNav, (nav: AppFrameNav) => void] {
  const [nav, setNav] = useState(() => storedNav(storageKey));

  const choose = (chosen: AppFrameNav) => {
    setNav(chosen);

    try {
      localStorage.setItem(storageKey, chosen);
    } catch {
      // Not stored: until the page is left only.
    }
  };

  return [nav, choose];
}

function storedNav(storageKey: string): AppFrameNav {
  try {
    const stored = localStorage.getItem(storageKey);

    return frameNavs.find((nav) => nav === stored) ?? DEFAULT_NAV;
  } catch {
    return DEFAULT_NAV;
  }
}
