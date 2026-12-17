import type { ReactNode } from 'react';
import { createElement, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { createRegistry } from '../components/shared/registry.js';
import type { UiTheme } from '../index.js';
import { AppRootElement } from '../index.js';
import type { PortalEntry } from '../wrappers/content-portals.js';
import type { AppRootProps } from './api/index.js';
import type { ReactOverlays } from './overlays.js';
import { createReactOverlays, OverlaysContext } from './overlays.js';

export { AppRoot };

const tagOf = createRegistry('app-root', () => class extends AppRootElement {});

// No dialogs and toasts of its own (an `AppRoot` inside another): nothing to render.
const NO_ENTRIES: readonly PortalEntry<ReactNode>[] = [];
const noEntries = (): readonly PortalEntry<ReactNode>[] => NO_ENTRIES;
const neverChanges = (): () => void => () => {};

/**
 * The i18n adapter and the theme of the elements inside: an internal provider element (`AppRootElement`), which they
 * ask, and whose changes they follow in place. A prop left out is the outer provider's (an `AppRoot`'s, or a
 * provider element's around the React root); without any provider, English texts and the default theme. On the
 * server only its children.
 *
 * The outermost one also has the app's dialogs and toasts (`useDialogs()`, `useToasts()`), mounted in its element,
 * and renders their React content.
 */
function AppRoot({ i18n, theme, dialogs, children }: AppRootProps): ReactNode {
  const outerOverlays = useContext(OverlaysContext);
  const look = useSameTheme(theme);
  const element = useRef<HTMLElement | null>(null);
  const dialogsConfig = useRef(dialogs);

  const [own] = useState<ReactOverlays | null>(() =>
    outerOverlays === null
      ? createReactOverlays({ mountTarget: () => element.current, dialogsConfig: () => dialogsConfig.current })
      : null
  );
  const overlays = outerOverlays ?? own;
  const entries = useSyncExternalStore(
    own?.portals.subscribe ?? neverChanges,
    own?.portals.snapshot ?? noEntries,
    noEntries,
  );

  // Read by the controller when a dialog opens: a new object on every render is no change.
  useLayoutEffect(() => {
    dialogsConfig.current = dialogs;
  });

  // Dialogs still open have nobody to answer them, and the toasts' stack is outside React's tree.
  useEffect(() => () => own?.dispose(), [own]);

  const provided = createElement(
    OverlaysContext.Provider,
    { value: overlays },
    children,
    ...entries.map((entry) => createPortal(entry.content, entry.container, String(entry.id))),
  );

  if (typeof customElements === 'undefined') {
    return provided;
  }

  // React sets them as the element's properties, before it is connected (so the elements inside get them at once).
  return createElement(tagOf(), { ref: element, i18n: i18n ?? null, theme: look ?? null }, provided);
}

// The theme as last given while its values stay the same (a theme made in a render is no change).
function useSameTheme(theme: UiTheme | undefined): UiTheme | undefined {
  const last = useRef(theme);

  if (theme !== last.current && JSON.stringify(theme) !== JSON.stringify(last.current)) {
    last.current = theme;
  }

  return last.current;
}
