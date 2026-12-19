import type { ButtonSize, ButtonType, ButtonVariant } from '../base.js';
import type { FormAssociatedElement } from './form-associated-element.js';

export type { ButtonElement };

/**
 * A button in the theme's look. In a form it submits or resets it.
 *
 * @tagname ui-button
 * @slot - The button's content: text, icons.
 * @csspart button - The native button inside.
 */
declare class ButtonElement extends FormAssociatedElement {
  /**
   * What the button does in its form: it submits it, resets it, or does nothing there.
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
}
