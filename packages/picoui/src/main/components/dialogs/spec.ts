// What the controller hands the dialog element for one dialog (internal): its props as plain values, and the content
// of its places. The renderer (`renderer.ts`) puts both on screen; describing a dialog again changes it in place, so
// an input the user has typed into survives.

import type { DialogContent } from '../../api/dialogs/content.js';
import type {
  ButtonRole,
  DialogButtonVariant,
  DialogSurface,
  DialogType,
  DialogWidth,
} from '../../api/dialogs/dialog.js';

export type { DialogButtonView, DialogProps, DialogSlots, DialogSpec };

/**
 * A footer button as the renderer gets it (see {@link DialogProps.buttons}): the renderer
 * draws it, or hands it to the caller's `render.actionButton`.
 */
interface DialogButtonView {
  /** A built-in button's role, or `"action"` for a button of the dialog's own. */
  role: ButtonRole | 'action';
  /** The key of a button of the dialog's own (`role: "action"`). */
  action?: string;
  variant: DialogButtonVariant;
  /** Busy: the button shows a spinner. */
  loading: boolean;
  /** See {@link DialogActionButtonRender.disabled}. */
  disabled: boolean;
  /** See {@link DialogActionButtonRender.invalid}. */
  invalid: boolean;
  text: string;
  onClick: () => void;
}

/**
 * Data for the dialog element, as plain values. Framework content never appears here —
 * it goes in {@link DialogSlots}.
 *
 * Every key is always present, `null` for absent, never omitted. That's deliberate: it
 * lets the renderer use one fixed template with static bindings. In particular `lit-html`
 * has no spread directive, so a variable-shaped record would force one.
 */
interface DialogProps {
  dialogType: DialogType;
  /** See ConfirmDialogConfig.critical. */
  critical: boolean;
  surface: DialogSurface;
  /** The named width of the dialog or drawer. */
  width: DialogWidth;
  /** Whether the dialog has a Maximize/Restore button (see DialogConfig.maximizable). */
  maximizable: boolean;
  /**
   * Whether it fills the viewport now. Spec state, like the note: the controller owns it.
   */
  maximized: boolean;
  /** The text of that button for its state, translated ("Maximize" or "Restore"). */
  maximizeLabel: string;
  /** The close button's name, translated ("Close"); also the loading placeholder's ("Loading"). */
  closeLabel: string;
  loadingLabel: string;
  /**
   * Whether the dialog has a close button and Escape cancels it: `false` only for a progress
   * dialog the user cannot stop (see ProgressDialogConfig.cancelable).
   */
  closable: boolean;
  /**
   * The bar of a progress dialog, `null` in the other dialogs; its `value` from 0 to 1, or
   * `null` while indeterminate, and its `status` line (see ProgressDialogViewConfig.status),
   * `""` for none.
   */
  progress: { value: number | null; status: string } | null;
  /**
   * The opt-out checkbox in the footer (see DialogOptOutConfig.optOutKey), or `null` when
   * the dialog has none: its text ("Don't ask again", "Don't show again") and its state,
   * which the controller holds (see DialogOptOutCheckboxRender).
   */
  optOut: { label: string; checked: boolean } | null;
  onOptOutChange: (checked: boolean) => void;
  /**
   * The "Create another" checkbox in the footer (see FormDialogConfig.createAnother), or
   * `null` when the dialog has none: its text and its state, which the controller holds
   * (see DialogCreateAnotherCheckboxRender). Never together with `optOut` (forms have none).
   */
  createAnother: { label: string; checked: boolean } | null;
  onCreateAnotherChange: (checked: boolean) => void;
  /**
   * The validity of the form by the browser's constraints changed, as the element reads it
   * (see FormDialogConfig.disableInvalidConfirm): after each render and on every input.
   */
  onValidityChange: (valid: boolean) => void;
  /** The text of the toggle of the details (see DialogViewConfig.details), translated ("Details"). */
  detailsLabel: string;
  /** The text of the details' copy button, translated ("Copy"), and after a copy ("Copied"). */
  copyLabel: string;
  copiedLabel: string;
  onToggleMaximize: () => void;
  /** Caller stylesheet text, scoped by the element to its own instance. */
  styles: string | null;
  /** Whether the content slot is wrapped in a <form> (form dialogs). */
  hasForm: boolean;
  /**
   * Whether that <form> runs the browser's own constraint validation. False puts
   * `novalidate` on it, which is what a caller whose schema owns the reporting asks for
   * (see FormDialogConfig.nativeValidation). Always present, `true` when there is no
   * form at all.
   */
  nativeValidation: boolean;
  buttons: readonly DialogButtonView[];
  /** Index of the button Enter triggers, or null (critical dialogs prime nothing). */
  defaultButtonIndex: number | null;
  /**
   * Render the round placeholder instead of a dialog: a scope that has nothing to show
   * yet puts this up, and swaps it for the first real dialog when one is ready. Every
   * slot is empty while it is set.
   *
   * It travels as a prop rather than as a separate mount path because it is the *same*
   * element and the same open `<dialog>` — that is what keeps the modal backdrop up
   * across the handoff. The renderer needs to do nothing about it beyond passing it on.
   */
  spinnerOnly: boolean;
  onClose: () => void;
  onCancel: () => void;
  /**
   * The note the library renders inside its own box, or null for none. Plain data, not a
   * slot: the box is shadow chrome.
   */
  note: { title?: string; message: string; tone: 'error' | 'question' } | null;
  /**
   * Whether a question is asked (FormAttempt.ask): its text is the note (tone
   * "question", or "error" with `danger`), `buttons` are its two answers, and the body
   * cannot be edited.
   */
  asking: boolean;
  /** The header title shown in place of the dialog's own (FormAskConfig.title). */
  askTitle?: string;
  /**
   * The user dismissed the note (by typing, or by pressing a button). The note itself is
   * spec state — the controller drops it and re-renders. The element has already played
   * the collapse by the time this fires, so what it collapsed was still on screen for it.
   */
  onNoteDismiss: () => void;
}

/**
 * The framework-owned regions. Same rule as {@link DialogProps}: every key present,
 * `null` for absent — so the renderer renders a fixed set of slots and lets the framework
 * diff their contents.
 */
interface DialogSlots {
  icon: DialogContent;
  title: DialogContent;
  subtitle: DialogContent;
  headerActions: DialogContent;
  intro: DialogContent;
  content: DialogContent;
  outro: DialogContent;
  /** Collapsed below the body's parts (see DialogViewConfig.details); `null` in form dialogs. */
  details: DialogContent;
}

/** Everything the renderer needs to render one dialog element. */
interface DialogSpec {
  props: DialogProps;
  slots: DialogSlots;
}
