export type { ColumnElement };

/**
 * A child of a columns element: how many of its columns it spans and from which one on, also from
 * the columns element's medium width (36em) and large width (60em) on. A span larger than the
 * columns is cut to them.
 *
 * @tagname ui-column
 * @slot - The column's content.
 */
declare class ColumnElement extends HTMLElement {
  /**
   * How many columns it spans; all of them by default.
   *
   * @default Infinity
   * @attr span
   * @reflect
   */
  span: number;

  /**
   * How many columns it spans from the columns element's medium width (36em) on; `null`: `span`.
   *
   * @default null
   * @attr span-medium
   * @reflect
   */
  spanMedium: number | null;

  /**
   * How many columns it spans from the columns element's large width (60em) on; `null`:
   * `spanMedium`.
   *
   * @default null
   * @attr span-large
   * @reflect
   */
  spanLarge: number | null;

  /**
   * The column it starts in, from 1; `null`: the next free place.
   *
   * @default null
   * @attr start
   * @reflect
   */
  start: number | null;

  /**
   * The column it starts in from the columns element's medium width (36em) on; `null`: `start`.
   *
   * @default null
   * @attr start-medium
   * @reflect
   */
  startMedium: number | null;

  /**
   * The column it starts in from the columns element's large width (60em) on; `null`:
   * `startMedium`.
   *
   * @default null
   * @attr start-large
   * @reflect
   */
  startLarge: number | null;

  /**
   * How many rows it spans.
   *
   * @default 1
   * @attr row-span
   * @reflect
   */
  rowSpan: number;
}
