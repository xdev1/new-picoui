// -------------------------------------------------------------------
// # Button configs
// -------------------------------------------------------------------

import type { ButtonRole, DialogButton, DialogButtonVariant, DialogType } from '../../../api/dialogs/dialog.js';
import type { DialogsTextKey } from '../texts.js';

export type { ButtonConfig, ButtonTexts };
export { builtInButtons, cancelBtn, confirmBtn, confirmBtnDanger, withOwnButtons };

interface ButtonConfig {
  /**
   * The built-in button's role: `cancel` resolves the canceled branch, the others are the
   * result's action, and `buttons[role]` changes its text. `null` for a button of the
   * dialog's own.
   */
  role: ButtonRole | null;
  variant: DialogButtonVariant;
  danger: boolean;
  text?: string;
  defaultTextKey: DialogsTextKey;
  /** Whether pressing this button should submit + validate the (optional) form. */
  validate: boolean;
  /** The key of a button of the dialog's own (see DialogButtons). */
  action?: string;
}

// `buttons` as the controller reads it: by any key (the types of the methods check the keys).
type ButtonTexts = Readonly<Record<string, string | DialogButton | undefined>>;

const buttonRoles: readonly string[] = ['ok', 'confirm', 'decline', 'cancel'] satisfies ButtonRole[];

// All built-in buttons, built by one small factory. Buttons that submit + validate the form
// are exactly the non-secondary ones, so `validate` is derived rather than repeated.
function btn(role: ButtonRole, variant: DialogButtonVariant, defaultTextKey: DialogsTextKey): ButtonConfig {
  return {
    role,
    variant,
    danger: false,
    defaultTextKey,
    validate: variant !== 'secondary',
  };
}

const okBtn = btn('ok', 'primary', 'dialogButtonOk');
const okBtnDanger: ButtonConfig = { ...okBtn, danger: true };
const confirmBtn = btn('confirm', 'primary', 'dialogButtonOk');
const confirmBtnDanger: ButtonConfig = { ...confirmBtn, danger: true };
const cancelBtn = btn('cancel', 'secondary', 'dialogButtonCancel');
const yesBtn = btn('confirm', 'primary', 'dialogButtonYes');
const yesBtnDanger: ButtonConfig = { ...yesBtn, danger: true };
const noBtn = btn('decline', 'secondary', 'dialogButtonNo');

// The built-in buttons of each kind of dialog: plain, and critical (only the dialogs that
// confirm something).
function builtInButtons(dialogType: DialogType, critical: boolean): ButtonConfig[] {
  switch (dialogType) {
    case 'info':
    case 'success':
      return [okBtn];
    case 'warn':
    case 'error':
      return [okBtnDanger];
    case 'confirm':
    case 'form':
      return [critical ? confirmBtnDanger : confirmBtn, cancelBtn];
    case 'decide':
      return [critical ? yesBtnDanger : yesBtn, noBtn, cancelBtn];
    case 'progress':
      return [cancelBtn];
  }
}

// The dialog's built-in buttons and its own (the keys of `buttons` that are no role). The
// footer is `row-reverse`, so the list runs from the primary button at the end to Cancel
// at the start: the built-in answers (Yes, No), the own ones (their keys' order reversed,
// so they read in that order from left to right), then Cancel.
function withOwnButtons(builtIn: ButtonConfig[], buttons: ButtonTexts | undefined): ButtonConfig[] {
  const own = Object.entries(buttons ?? {})
    .filter(([key, value]) => !buttonRoles.includes(key) && value !== undefined)
    .map(([key, value]): ButtonConfig => {
      const options = typeof value === 'string' ? { text: value } : value!;
      return {
        role: null,
        variant: options.variant ?? 'secondary',
        danger: options.danger ?? false,
        text: options.text,
        defaultTextKey: 'dialogButtonOk',
        validate: options.validate ?? true,
        action: key,
      };
    });

  const answers = builtIn.filter((button) => button.role !== 'cancel');
  const cancel = builtIn.filter((button) => button.role === 'cancel');
  return [...answers, ...own.reverse(), ...cancel];
}
