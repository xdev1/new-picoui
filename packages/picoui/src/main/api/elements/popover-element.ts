export type { PopoverElement };

/**
 * A surface with content of the app's (a few fields, a text with a link) at its content's first
 * element, the trigger: a click on the trigger opens and closes it; Escape and a press outside
 * close it.
 *
 * @tagname ui-popover
 * @slot - The trigger: one element, e.g. a button; no box of its own.
 * @slot content - What the popover shows.
 * @csspart popover - The surface.
 * @fires {Event} toggle - It opened or closed, by the user or the app; `open` says which.
 */
declare class PopoverElement extends HTMLElement {
  /**
   * Whether it is shown. Set by the app to open it, or to close it from its content.
   *
   * @default false
   * @attr open
   * @reflect
   */
  open: boolean;

  /**
   * The surface's name for assistive tech.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;
}
