import type { LayoutAlign, LayoutGap } from '../../common/layout.js';

export type { FlankElement, FlankSide };

/**
 * A flank: two children side by side, one keeping its own width, the other growing into the rest;
 * stacked when the other one would get too narrow.
 *
 * @tagname ui-flank
 * @slot - The two children: the flank and the other one, in this order with `side="start"`.
 */
declare class FlankElement extends HTMLElement {
  /**
   * The space between its children: `none`, `extra-small` (0.25em), `small` (0.5em), `medium` (1em)
   * or `large` (2em).
   *
   * @default 'medium'
   * @attr gap
   * @reflect
   */
  gap: LayoutGap;

  /**
   * Where its children are across its direction: `start`, `center`, `end`, `stretch` or `baseline`;
   * `start` by default.
   *
   * @default 'start'
   * @attr align
   * @reflect
   */
  align: LayoutAlign;

  /**
   * Which child keeps its own width: the first (`start`) or the last (`end`).
   *
   * @default 'start'
   * @attr side
   * @reflect
   */
  side: FlankSide;

  /**
   * The flank's width (a CSS length, `15em`); `''`: its content's.
   *
   * @default ''
   * @attr flank-width
   * @reflect
   */
  flankWidth: string;

  /**
   * The least width of the other child (a CSS length, `50%` of the element by default); narrower,
   * the two are stacked.
   *
   * @default '50%'
   * @attr content-min-width
   * @reflect
   */
  contentMinWidth: string;
}

/** Which child of a flank keeps its own width: the first (`start`) or the last (`end`). */
type FlankSide = 'start' | 'end';
