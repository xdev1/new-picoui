export type { TabPanelElement };

/**
 * The content of a tab of the tabs, paired with its tab by the same `value`; hidden while its tab
 * is not selected. No shadow root.
 *
 * @tagname ui-tab-panel
 * @slot - Its content.
 */
declare class TabPanelElement extends HTMLElement {
  /**
   * The value of its tab.
   *
   * @default ''
   * @attr value
   * @reflect
   */
  value: string;

  /** Whether it is the selected tab's panel (read only). */
  readonly active: boolean;
}
