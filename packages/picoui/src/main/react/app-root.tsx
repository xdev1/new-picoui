import type { ReactNode } from 'react';
import { createElement, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { createRegistry } from '../components/shared/registry.js';
import { createProviderHandle, setProviderElement } from '../components/shared/ui-context.js';
import type { Theme } from '../index.js';
import { AppRootElement } from '../index.js';
import type { AppRootProps } from './api/index.js';
import { createReactOverlays, OverlaysContext } from './overlays.js';
import {
  I18nContext,
  ProviderContext,
  ServerUiConfigContext,
  useI18n,
  useProviderAssignment,
} from './ui-config-context.js';

export { AppRoot };

const tagOf = createRegistry('app-root', () => class extends AppRootElement {});

/**
 * The i18n adapter and the theme of the components inside, also of one in a portal: an internal provider element
 * (`AppRootElement`), which their elements ask, and whose changes they follow in place. A prop left out is the outer provider's (an `AppRoot`'s, or a
 * provider element's around the React root); without any provider, English texts and the default theme. On a
 * server there is no provider element: its children, with both in React's context for the components inside.
 *
 * Its dialogs and toasts (`useDialogs()`, `useToasts()`) have its theme and texts, and it renders their React
 * content: the dialogs are mounted in its element, the toasts of every `AppRoot` in one stack, in the outermost one.
 */
function AppRoot({ i18n, theme, children }: AppRootProps): ReactNode {
  const outerOverlays = useContext(OverlaysContext);
  const look = useSameTheme(theme);
  const element = useRef<HTMLElement | null>(null);
  // What the components inside know of this provider: they belong to it wherever the document has them.
  const [handle] = useState(createProviderHandle);
  const assignOuter = useProviderAssignment();

  const setElement = useCallback((provider: HTMLElement | null) => {
    element.current = provider;
    // Itself a consumer of the `AppRoot` around it.
    assignOuter(provider);
    setProviderElement(handle, provider);
  }, [handle, assignOuter]);

  const [overlays] = useState(() =>
    createReactOverlays({
      mountTarget: () => element.current,
      provider: handle,
      sharedToasts: outerOverlays?.sharedToasts ?? null,
    })
  );
  const entries = useSyncExternalStore(
    overlays.portals.subscribe,
    overlays.portals.snapshot,
    overlays.portals.snapshot,
  );

  // Dialogs still open have nobody to answer them, and the toasts' stack is outside React's tree.
  useEffect(() => () => overlays.dispose(), [overlays]);

  const outerI18n = useI18n();

  const provided = createElement(
    I18nContext.Provider,
    { value: i18n ?? outerI18n },
    createElement(
      OverlaysContext.Provider,
      { value: overlays },
      children,
      ...entries.map((entry) => createPortal(entry.content, entry.container, String(entry.id))),
    ),
  );

  const outer = useContext(ServerUiConfigContext);

  // A server has no provider element: the components inside get both from React's context there.
  if (typeof customElements === 'undefined') {
    const value = { i18n: i18n ?? outer.i18n, theme: look ?? outer.theme };

    return createElement(ServerUiConfigContext.Provider, { value }, provided);
  }

  // React sets them as the element's properties, before it is connected (so the elements inside get them at once).
  return createElement(
    tagOf(),
    { ref: setElement, i18n: i18n ?? null, theme: look ?? null },
    createElement(ProviderContext.Provider, { value: handle }, provided),
  );
}

// The theme as last given while its values stay the same (a theme made in a render is no change).
function useSameTheme(theme: Theme | undefined): Theme | undefined {
  const last = useRef(theme);

  if (theme !== last.current && JSON.stringify(theme) !== JSON.stringify(last.current)) {
    last.current = theme;
  }

  return last.current;
}
