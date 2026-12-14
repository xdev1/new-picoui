import type { ReactElement } from 'react';
import { createContext, createElement, Fragment, useContext, useLayoutEffect } from 'react';

import type { DialogFormConfirm, DialogFormProps } from './api/index.js';

export type { DialogFormBox };
export { DialogForm, DialogFormContext };

// What the `DialogForm` in a form dialog's content tells its dialog: read when the user confirms or closes, so
// nothing renders again when it changes.
type DialogFormBox = {
  confirm: DialogFormConfirm | undefined;
  dirty: (() => boolean) | undefined;
  // A `DialogForm` is there: from now on the dialog asks it.
  registered(): void;
};

// Around the content of a form dialog only.
const DialogFormContext = createContext<DialogFormBox | null>(null);

/**
 * The form in the content of a form dialog (`dialogs.form()`) that confirms the dialog itself: for a form whose
 * state is in the content (a form engine's hook). It renders only its children (the dialog has the `<form>`).
 * Outside the content of a form dialog it throws.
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
