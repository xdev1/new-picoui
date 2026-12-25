export type { SplitPanelElement, SplitPanelOrientation, SplitPanelPane };

/**
 * Two panes with a divider between them, which the user drags to give one of them more room: a
 * tree beside a table, a list beside its content. In a narrow place one pane shows at a time.
 *
 * @tagname ui-split-panel
 * @slot start - The first pane's content.
 * @slot end - The second pane's content.
 * @csspart pane - A pane; each scrolls on its own.
 * @csspart divider - The line between the panes, which is dragged.
 * @fires {Event} input - The user moved the divider: with each step of a drag and each key; the
 *   app reads `position`.
 * @fires {Event} change - The user is done moving the divider: a drag ended, a key, a double click.
 * @fires {Event} toggle - `single` changed: one pane shows from now on, or both again.
 */
declare class SplitPanelElement extends HTMLElement {
  /**
   * The size of the primary pane, a CSS length (`'15em'`, `'30%'`); the other pane has the rest.
   * The user's dragging sets it, in the unit it has.
   *
   * @default '50%'
   * @attr position
   * @reflect
   */
  position: string;

  /**
   * The pane that has the `position`'s size, and keeps it when the element gets another size.
   *
   * @default 'start'
   * @attr primary
   * @reflect
   */
  primary: SplitPanelPane;

  /**
   * The least size of the primary pane, a CSS length; `''`: none.
   *
   * @default ''
   * @attr min
   * @reflect
   */
  min: string;

  /**
   * The most size of the primary pane, a CSS length (`'60%'`, `'calc(100% - 20em)'`); `''`: none.
   *
   * @default ''
   * @attr max
   * @reflect
   */
  max: string;

  /**
   * The panes side by side (`horizontal`) or one above the other (`vertical`).
   *
   * @default 'horizontal'
   * @attr orientation
   * @reflect
   */
  orientation: SplitPanelOrientation;

  /**
   * The divider cannot be moved: only a line.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;

  /**
   * The size of the element (its width, with `vertical` its height) below which only one pane
   * shows, a CSS length (`'45em'`); `''`: always both.
   *
   * @default ''
   * @attr single-below
   * @reflect
   */
  singleBelow: string;

  /**
   * The pane that shows while only one does (`single`); the app sets it, e.g. with a choice in the
   * other pane.
   *
   * @default 'end'
   * @attr shown
   * @reflect
   */
  shown: SplitPanelPane;

  /**
   * The divider's name for assistive tech; `''`: the package's text ("Resize").
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /** Whether only one pane shows, the element being smaller than `singleBelow`. */
  readonly single: boolean;
}

/** One of the two panes of a split panel. */
type SplitPanelPane = 'start' | 'end';

/** How the panes of a split panel lie: side by side, or one above the other. */
type SplitPanelOrientation = 'horizontal' | 'vertical';
