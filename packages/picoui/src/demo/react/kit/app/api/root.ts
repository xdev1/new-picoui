import type { ReactNode } from 'react';

import type { UiTheme } from '../../../../../main/react/index.js';
import type { MicroAppProviderProps } from '../../core/micro-app/api/provider.js';

export type { AppRootProps };

/** The props of `AppRoot`. */
type AppRootProps = Omit<MicroAppProviderProps, 'children'> & {
  /** The look of everything inside (`createUiTheme()`); without one, the provider's around the app, else the default. */
  theme?: UiTheme;
  children: ReactNode;
};
