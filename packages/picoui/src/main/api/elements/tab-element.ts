export type { TabElement };

/**
 * A tab of the tabs: its content is its label, its `value` names its panel. No shadow root.
 *
 * @tagname ui-tab
 * @slot - Its label: text, icons.
 */
declare class TabElement extends HTMLElement {
  /**
   * The value that pairs it with its panel and that the owner's `value` names.
   *
   * @default ''
   * @attr value
   * @reflect
   */
  value: string;

  /**
   * Whether it cannot be chosen; the arrow keys skip it.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;

  /** Whether it is the owner's selected tab (read only). */
  readonly selected: boolean;
}
