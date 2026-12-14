import type { ReactNode } from 'react';
import { createContext, createElement, useContext, useLayoutEffect, useMemo, useRef } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import type { UiContextValue } from '../components/shared/ui-context.js';
import { askUiConfig, ContextRequestEvent, uiContext } from '../components/shared/ui-context.js';
import type { UiTheme } from '../index.js';
import { AppRootElement } from '../index.js';
import type { AppRootProps } from './api/index.js';

export { AppRoot, useProvidedConfig };

// The provider's values in the React tree: they reach a field across a portal, which the DOM's request does not.
const UiReactContext = createContext<UiContextValue | null>(null);

const tagOf = createRegistry('app-root', () => class extends AppRootElement {});

/**
 * The i18n adapter and the theme of the fields inside: an internal provider element (`AppRootElement`), so the
 * fields follow a change in place, and React's context, so they get them across a portal too. A prop left out is the
 * outer provider's; without any provider, English texts and the default theme. On the server only its children.
 */
function AppRoot({ i18n, theme, children }: AppRootProps): ReactNode {
  const outer = useContext(UiReactContext);
  const look = useSameTheme(theme);
  const adapter = i18n ?? outer?.i18n;
  const inherited = look ?? outer?.theme;
  const value = useMemo(() => ({ i18n: adapter, theme: inherited }), [adapter, inherited]);
  const provided = createElement(UiReactContext.Provider, { value }, children);

  if (typeof customElements === 'undefined') {
    return provided;
  }

  // React sets them as the element's properties, before it is connected (so the fields get them at once).
  return createElement(tagOf(), { i18n: i18n ?? null, theme: look ?? null }, provided);
}

// The theme as last given while its values stay the same (a theme made in a render is no change).
function useSameTheme(theme: UiTheme | undefined): UiTheme | undefined {
  const last = useRef(theme);

  if (theme !== last.current && JSON.stringify(theme) !== JSON.stringify(last.current)) {
    last.current = theme;
  }

  return last.current;
}

// A field component's element answers its own request from React's provider (when there is one), and asks again
// once mounted and after every change: across a portal the first request, on connect, reached no provider.
function useProvidedConfig(element: HTMLElement | null): void {
  const value = useContext(UiReactContext);

  useLayoutEffect(() => {
    if (element === null || value === null) {
      return;
    }

    const answer = (event: Event) => {
      if (
        event instanceof ContextRequestEvent && event.context === uiContext && event.contextTarget === element
      ) {
        event.stopPropagation();
        event.callback(value, () => {});
      }
    };

    element.addEventListener('context-request', answer);
    (element as HTMLElement & { [askUiConfig]: () => void })[askUiConfig]();

    return () => element.removeEventListener('context-request', answer);
  }, [element, value]);
}
