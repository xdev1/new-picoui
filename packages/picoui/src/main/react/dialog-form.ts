import type { ReactElement } from 'react';
import { createContext, createElement, Fragment, useContext, useLayoutEffect } from 'react';

import type { DialogFormBox } from '../wrappers/overlays.js';
import type { DialogFormProps } from './api/index.js';

export { DialogForm, DialogFormContext, useInFormDialog };

// Around the content of a form dialog only.
const DialogFormContext = createContext<DialogFormBox | null>(null);

/** Whether a component is in the content of a form dialog, where a `DialogForm` may be. */
const useInFormDialog = (): boolean => useContext(DialogFormContext) !== null;

/**
 * The form in the content of a form dialog (`dialogs.form()`) that confirms the dialog itself: for a form whose
 * state is in the content (a form engine's hook). It renders only its children (the dialog has the `<form>`).
 * Outside the content of a form dialog it throws, and in a dialog with `process`: one of the two does the work.
 */
function DialogForm({ confirm, dirty, children }: DialogFormProps): ReactElement {
  const box = useContext(DialogFormContext);

  if (box === null) {
    throw new Error('<DialogForm> is only for the content of a form dialog (dialogs.form()).');
  }

  // Those of the last render.
  useLayoutEffect(() => {
    box.confirm = confirm;
    box.dirty = dirty;
    box.registered();
  });

  useLayoutEffect(() => () => {
    box.confirm = undefined;
    box.dirty = undefined;
  }, [box]);

  return createElement(Fragment, null, children);
}
