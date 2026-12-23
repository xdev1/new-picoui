export type {
  ActionSeparator,
  ColumnAlign,
  FooterMode,
  PagerPosition,
  RowActionLook,
  SelectionAppearance,
  TableDensity,
  TableFilterPlacement,
  TableLayout,
};

type TableDensity = 'compact' | 'normal' | 'comfortable';

type FooterMode = 'always' | 'auto' | 'never';

type PagerPosition = 'footer' | 'toolbar';

/**
 * Where the filters open: `drawer` as a drawer of this package's dialogs, at the window's end edge;
 * `dialog` as a dialog in the middle of the window; `table` in a drawer over the table itself,
 * without a layer of its own. `auto` (the default) is `drawer`, and `table` for a table that is
 * itself in a modal dialog or drawer.
 */
type TableFilterPlacement = 'auto' | 'table' | 'drawer' | 'dialog';

type TableLayout = 'auto' | 'table' | 'cards';

/**
 * How what is selected shows (the data table's rows, the nav tree's active item): on a gray ground
 * (`neutral`) or in the accent, on a tint of it (`accent`).
 */
type SelectionAppearance = 'neutral' | 'accent';

type RowActionLook = 'icon' | 'label' | 'iconAndLabel';

type ColumnAlign = 'start' | 'center' | 'end';

type ActionSeparator = { type: 'separator' };
