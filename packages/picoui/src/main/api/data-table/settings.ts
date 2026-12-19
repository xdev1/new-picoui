export type {
  ActionSeparator,
  ActionVariant,
  ColumnAlign,
  FilterDrawerPlace,
  FooterMode,
  PagerPosition,
  RowActionLook,
  SelectionAppearance,
  SelectionMode,
  TableDensity,
  TableLayout,
};

type SelectionMode = 'none' | 'single' | 'multi';

type TableDensity = 'compact' | 'normal' | 'comfortable';

type FooterMode = 'always' | 'auto' | 'never';

type PagerPosition = 'footer' | 'toolbar';

/**
 * Where the filters open: `window` as a drawer of this package's dialogs, at the window's end edge;
 * `dialog` as a dialog in the middle of the window; `table` in a drawer over the table itself,
 * without a layer of its own. `auto` (the default) is `window`, and `table` for a table that is
 * itself in a modal dialog or drawer.
 */
type FilterDrawerPlace = 'auto' | 'table' | 'window' | 'dialog';

type TableLayout = 'auto' | 'table' | 'cards';

type SelectionAppearance = 'neutral' | 'accent';

type RowActionLook = 'icon' | 'label' | 'iconAndLabel';

type ColumnAlign = 'start' | 'center' | 'end';

type ActionVariant = 'primary' | 'secondary' | 'tertiary' | 'danger';

type ActionSeparator = { type: 'separator' };
