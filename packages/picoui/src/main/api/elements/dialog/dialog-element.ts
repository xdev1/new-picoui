export type { DialogClosedBy, DialogElement, DialogSurface, DialogWidth };

/**
 * Where a dialog is shown: `"dialog"` is the centered box, `"drawer"` a full-height panel sliding
 * in from the inline-end edge.
 */
type DialogSurface = 'dialog' | 'drawer';

/**
 * How wide a dialog or a drawer is: `"default"` the surface's own sizing (a centered dialog fits
 * its text, up to 26em; a drawer is `"medium"`), `"medium"` (30em), `"wide"` (48em), `"extraWide"`
 * (64em), `"full"` the whole viewport but a margin (2em on each side of a dialog, 2em on the open
 * side of a drawer). Content that needs more room widens it; never wider than the viewport.
 */
type DialogWidth = 'default' | 'medium' | 'wide' | 'extraWide' | 'full';

/**
 * What the user can close a dialog with, like the native `<dialog>`'s `closedby`: `"closerequest"`
 * Escape and the close button, `"any"` these and a click on the backdrop, `"none"` none of them,
 * and no close button.
 */
type DialogClosedBy = 'any' | 'closerequest' | 'none';

/**
 * A modal dialog with content of the app's: a header (its heading, its subheading, an icon, its
 * actions, the close button), the content, and a footer of buttons. The app opens and closes it by
 * `open`; a close by the user fires the cancelable `cancel` first.
 *
 * @tagname ui-dialog
 * @slot - The body: the dialog's content; it scrolls.
 * @slot heading - Replaces the heading's text, for a heading that is more than a text.
 * @slot subheading - Replaces the subheading's text.
 * @slot icon - Before the heading.
 * @slot actions - At the end of the header, before the close button: small actions of the content.
 * @slot footer - One row below the body, its content at the end: the dialog's buttons. A submit
 *   button there without a form of its own submits the body's first form.
 * @csspart dialog - The surface.
 * @csspart header - The line of the icon, the headings, the actions and the header's buttons.
 * @csspart heading - The heading.
 * @csspart subheading - The subheading, below the heading.
 * @csspart body - The box around the content.
 * @csspart footer - The row of the footer.
 * @csspart close - The close button.
 * @csspart maximize - The Maximize and Restore button.
 * @fires {Event} cancel - The user asks to close it (Escape, the close button, a click on the
 *   backdrop with `closedBy` `"any"`); canceled, it stays open.
 * @fires {Event} toggle - It opened or closed, by the user or the app; `open` says which.
 */
declare class DialogElement extends HTMLElement {
  /**
   * Whether it is shown, modal: the page behind it is inert. Set by the app to open and to close
   * it; a close by the user sets it to `false`.
   *
   * @default false
   * @attr open
   * @reflect
   */
  open: boolean;

  /**
   * The heading, in the header; it names the dialog for assistive tech. `''`: none.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * A second line below the heading, muted. `''`: none.
   *
   * @default ''
   * @attr subheading
   * @reflect
   */
  subheading: string;

  /**
   * Where it is shown: the centered box, or a drawer at the inline-end edge.
   *
   * @default 'dialog'
   * @attr surface
   * @reflect
   */
  surface: DialogSurface;

  /**
   * How wide it is.
   *
   * @default 'default'
   * @attr width
   * @reflect
   */
  width: DialogWidth;

  /**
   * Whether it has a Maximize button before its close button, which fills the whole viewport
   * (`maximized`) and then restores its size.
   *
   * @default false
   * @attr maximizable
   * @reflect
   */
  maximizable: boolean;

  /**
   * Whether it fills the whole viewport now; only with `maximizable`. The user's Maximize and
   * Restore set it too.
   *
   * @default false
   * @attr maximized
   * @reflect
   */
  maximized: boolean;

  /**
   * What the user can close it with: Escape and the close button, also a click on the backdrop,
   * or nothing (no close button).
   *
   * @default 'closerequest'
   * @attr closedby
   * @reflect
   */
  closedBy: DialogClosedBy;
}
