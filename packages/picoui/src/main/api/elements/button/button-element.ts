import type { FormAssociatedElement } from '../../common/form-associated-element.js';

export type { ButtonElement, ButtonSize, ButtonType, ButtonVariant };

/**
 * A button in the theme's look. In a form it submits or resets it.
 *
 * @tagname ui-button
 * @slot - The button's content: text, icons.
 * @csspart button - The native button inside.
 */
declare class ButtonElement extends FormAssociatedElement {
  /**
   * What the button does in its form: it submits it, resets it, or does nothing there. The form's
   * `submit` event has no `submitter`: the browser takes only its own buttons as submitters. Its
   * `name` and `value` are in the form's data while it submits the form.
   *
   * @default 'submit'
   * @attr type
   * @reflect
   */
  type: ButtonType;

  /**
   * The look.
   *
   * @default 'secondary'
   * @attr variant
   * @reflect
   */
  variant: ButtonVariant;

  /**
   * Whether it destroys something ("Delete"): in the danger color, as loud as its `variant` says:
   * outlined, `primary` filled (a destructive main action), `subtle` and `link` only the text.
   *
   * @default false
   * @attr danger
   * @reflect
   */
  danger: boolean;

  /**
   * The size: the text size, which the padding follows.
   *
   * @default 'medium'
   * @attr size
   * @reflect
   */
  size: ButtonSize;

  /**
   * Whether it is off: no focus, no click.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;

  /**
   * The name of its value in the form's data, while it submits the form (like a `<button>`'s);
   * `''`: none.
   *
   * @default ''
   * @attr name
   * @reflect
   */
  name: string;

  /**
   * Its value in the form's data, under `name`, while it submits the form: tells which button
   * submitted it (like a `<button>`'s).
   *
   * @default ''
   * @attr value
   * @reflect
   */
  value: string;
}

/** The size of a button: only its text size, the padding follows it. */
type ButtonSize = 'small' | 'medium' | 'large';

/**
 * What a button does in its form: submits it (the default, like a `<button>`), resets it, or
 * nothing.
 */
type ButtonType = 'submit' | 'reset' | 'button';

/**
 * The look of a button, how loud it is: `secondary` (the default), `primary` (the main action of a
 * view, at most one), `subtle` (a quiet one: a background only on hover), `link` (one that reads
 * like a link, in text).
 */
type ButtonVariant = 'secondary' | 'primary' | 'subtle' | 'link';
