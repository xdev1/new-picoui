import { createContext } from 'react';

import type { I18nAdapter, UiTheme } from '../index.js';

export type { ServerUiConfig };
export { ServerUiConfigContext };

// The adapter and the theme of the `AppRoot`s around a component, on a server: there is no provider element to ask
// there. In the browser the elements ask their provider element, and nothing reads this context.
type ServerUiConfig = {
  readonly i18n: I18nAdapter | undefined;
  readonly theme: UiTheme | undefined;
};

const ServerUiConfigContext = createContext<ServerUiConfig>({ i18n: undefined, theme: undefined });
