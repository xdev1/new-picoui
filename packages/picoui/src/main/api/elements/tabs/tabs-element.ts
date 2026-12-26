export type { TabsAlign, TabsElement, TabsOrientation };

/**
 * Tabs: its tab children make the tablist, its panel children the panels, paired by their `value`;
 * only the selected tab's panel shows.
 *
 * @tagname ui-tabs
 * @slot - The tabs (`TabElement`).
 * @slot panel - The panels (`TabPanelElement`): each sets its slot itself.
 * @csspart tablist - The tablist: the row or column of tabs.
 * @csspart panels - The box of the panels.
 * @fires {Event} change - The user chose another tab, or a submit that failed showed the tab of its
 * first invalid field.
 */
declare class TabsElement extends HTMLElement {
  /**
   * A row of tabs above the panel, or a column beside it.
   *
   * @default 'horizontal'
   * @attr orientation
   * @reflect
   */
  orientation: TabsOrientation;

  /**
   * The side the tabs hug: a row at its start or end, a column's labels at theirs. `null`: `start`
   * for a row, `end` for a column (next to the panel).
   *
   * @default null
   * @attr tab-align
   * @reflect
   */
  tabAlign: TabsAlign | null;

  /**
   * The tablist's name for assistive tech (e.g. `'Settings'`); `''` for none.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /**
   * The selected tab's value: the attribute's while it names a tab, else the first enabled tab's
   * (the attribute stays: a tab that comes later is still found). `''` without tabs.
   *
   * @attr value
   */
  value: string;
}

/**
 * The side the tabs hug: `start` or `end` (a row of tabs: in the row; a column: the labels in the
 * column).
 */
type TabsAlign = 'start' | 'end';

/**
 * How tabs are laid out: `horizontal` (the default) a row above the panel, `vertical` a column
 * beside it.
 */
type TabsOrientation = 'horizontal' | 'vertical';
