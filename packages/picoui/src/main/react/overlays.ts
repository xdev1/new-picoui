import type { ReactNode } from 'react';
import { createContext, createElement, useContext } from 'react';

import type { Overlays, OverlaysConfig } from '../wrappers/overlays.js';
import { createOverlays } from '../wrappers/overlays.js';
import type { DialogsController, ToastsController } from './api/index.js';
import { DialogFormContext } from './dialog-form.js';

export type { ReactOverlays };
export { createReactOverlays, OverlaysContext, useDialogs, useToasts };

// The dialogs and the toasts of an `AppRoot`, with React content.
type ReactOverlays = Overlays<ReactNode>;

const OverlaysContext = createContext<ReactOverlays | null>(null);

function createReactOverlays(config: Omit<OverlaysConfig<ReactNode>, 'withForm'>): ReactOverlays {
  return createOverlays<ReactNode>({
    ...config,
    withForm: (content, box) => createElement(DialogFormContext, { value: box }, content),
  });
}

/**
 * The dialogs of the nearest `AppRoot`: the dialogs controller with React content (`content: <CustomerForm />`). The
 * same object for the `AppRoot`'s life.
 */
function useDialogs(): DialogsController {
  return useOverlays('useDialogs').dialogs;
}

/**
 * The toasts of the nearest `AppRoot`: the toasts controller with React content. The same object for the `AppRoot`'s
 * life.
 */
function useToasts(): ToastsController {
  return useOverlays('useToasts').toasts;
}

function useOverlays(hook: string): ReactOverlays {
  const overlays = useContext(OverlaysContext);

  if (overlays === null) {
    throw new Error(`${hook}() must be used inside an <AppRoot>.`);
  }

  return overlays;
}
