import { createContext, useCallback, useContext, useRef } from 'react';

import type { ProviderHandle } from '../components/shared/ui-context.js';
import { assignProvider } from '../components/shared/ui-context.js';
import type { I18nAdapter, UiTheme } from '../index.js';

export type { ServerUiConfig };
export { ProviderContext, ServerUiConfigContext, useProviderAssignment };

// The adapter and the theme of the `AppRoot`s around a component, on a server: there is no provider element to ask
// there.
type ServerUiConfig = {
  readonly i18n: I18nAdapter | undefined;
  readonly theme: UiTheme | undefined;
};

const ServerUiConfigContext = createContext<ServerUiConfig>({ i18n: undefined, theme: undefined });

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
