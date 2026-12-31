import { createContext, useCallback, useContext, useRef } from 'react';

import type { ProviderHandle } from '../components/shared/ui-context.js';
import { assignProvider } from '../components/shared/ui-context.js';
import type { I18nAdapter, Theme } from '../index.js';

export type { ServerUiConfig };
export { I18nContext, ProviderContext, ServerUiConfigContext, useI18n, useProviderAssignment };

// The adapter and the theme of the `AppRoot`s around a component, on a server: there is no provider element to ask
// there.
type ServerUiConfig = {
  readonly i18n: I18nAdapter | undefined;
  readonly theme: Theme | undefined;
};

const ServerUiConfigContext = createContext<ServerUiConfig>({ i18n: undefined, theme: undefined });

// The adapter of the `AppRoot`s around a component, for a package whose own React components have texts. A provider element
// outside React's tree is not asked.
const I18nContext = createContext<I18nAdapter | undefined>(undefined);

/** The adapter of the nearest `AppRoot` with one; `undefined`: English. */
const useI18n = (): I18nAdapter | undefined => useContext(I18nContext);

// The `AppRoot` around a component, in the browser: its provider element. `null`: none of React's tree, so the
// component's element asks the providers around it in the document.
const ProviderContext = createContext<ProviderHandle | null>(null);

// For a component's element (given when it is there, `null` when it goes): it belongs to the `AppRoot` of React's
// tree, also where the document has it elsewhere (a portal).
function useProviderAssignment(): (element: Element | null) => void {
  const handle = useContext(ProviderContext);
  const end = useRef<(() => void) | undefined>(undefined);

  return useCallback((element: Element | null) => {
    end.current?.();
    end.current = element === null || handle === null ? undefined : assignProvider(element, handle);
  }, [handle]);
}
