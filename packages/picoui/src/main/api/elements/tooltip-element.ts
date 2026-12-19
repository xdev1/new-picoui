export type { TooltipElement };

/**
 * A short text about its content, the trigger: shown while the pointer rests on the trigger or the
 * keyboard's focus is on it.
 *
 * @tagname ui-tooltip
 * @slot - The trigger: one element, e.g. a button; no box of its own.
 * @csspart tooltip - The box with the text.
 */
declare class TooltipElement extends HTMLElement {
  /**
   * The tooltip's text, a line break in it (`\n`) a new line; empty: no tooltip. Also the trigger's
   * name for assistive tech where it has none (an icon-only button), else its description.
   *
   * @default ''
   * @attr text
   * @reflect
   */
  text: string;
}
