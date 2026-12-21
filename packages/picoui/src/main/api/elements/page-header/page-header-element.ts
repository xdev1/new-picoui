export type { PageHeaderElement };

/**
 * The header of a page: its title with its badges, its subtitle below, and its actions at the end
 * of the line.
 *
 * @tagname ui-page-header
 * @slot badges - After the title (e.g. a status, as badges).
 * @slot actions - At the end of the line (e.g. buttons); in a narrow header below the title.
 * @csspart header - The whole header.
 * @csspart heading - The title.
 * @csspart subheading - The subtitle.
 */
declare class PageHeaderElement extends HTMLElement {
  /**
   * The page's title; `''`: none.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * Below the title, muted; `''`: none.
   *
   * @default ''
   * @attr subheading
   * @reflect
   */
  subheading: string;
}
