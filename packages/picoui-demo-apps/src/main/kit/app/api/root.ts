import type { ReactNode } from 'react';

import type { Theme } from 'picoui/react';

import type { MicroAppProviderProps } from '../../core/micro-app/api/provider.js';

export type { AppRootProps };

/** The props of `AppRoot`. */
type AppRootProps = Omit<MicroAppProviderProps, 'children'> & {
  /** The look of everything inside (`createTheme()`); without one, the provider's around the app, else the default. */
  theme?: Theme;
  children: ReactNode;
};
