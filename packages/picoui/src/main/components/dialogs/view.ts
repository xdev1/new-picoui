// -------------------------------------------------------------------
// Internal bridge types between the scope/controller and the dialog element.
// The controller produces a DialogSpec (see spec.ts); the mount layer hands it to the
// bound adapter and gives back a DialogMount. Neither is part of the public API.
// -------------------------------------------------------------------

import type { I18nAdapter } from '../../index.js';
import type { FormChanges } from './form-changes.js';
import type { DialogSpec } from './spec.js';

export type { DialogButtonView } from './spec.js';
export type { DialogMount, ResolvedNote };

interface ResolvedNote {
  title?: string | undefined;
  message: string;
  /** See DialogNoteRender.tone. */
  tone: 'error' | 'question';
}

interface DialogMount {
  /**
   * Put a dialog on screen. Whatever is there already (the spinner placeholder, or the
   * previous dialog of a scope) fades out first and the new one grows in — without ever
   * closing the `<dialog>`, so the modal backdrop stays up for the whole scope.
   */
  show(spec: DialogSpec): void;
  /**
   * Re-render in place: no entrance animation, no focus change. Whether that disturbs the
   * caller's content is the renderer's business — an unchanged slot is diffed, not rebuilt,
   * which is what keeps an <input> the user has typed into intact.
   */
  update(spec: DialogSpec): void;
  close(): Promise<void>;
  /** The form element rendered inside the dialog, if any. */
  getForm(): HTMLFormElement | null;
  /** The adapter of the dialog's provider, for the controller's texts. */
  i18n(): I18nAdapter | undefined;
  /**
   * Move focus to the form's first `aria-invalid="true"` control, falling back to
   * `[autofocus]`. Called when a validator turns a confirm click down; a no-op when the
   * form marks neither.
   */
  focusFirstInvalid(): void;
  /** The focus as on open (see Dialog.focusStart). */
  focusStart(): void;
  /** Whether the user changes the form of the dialog on screen, watched until `signal` aborts. */
  watchFormChanges(signal: AbortSignal): FormChanges;
}
