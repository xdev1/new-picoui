import type { IconContent } from '../../common/icon.js';
import type { ButtonVariant } from '../button/button-element.js';
import type { TableText } from './content.js';
import type { RowGroup } from './query.js';
import type { ActionSeparator } from './settings.js';

export type {
  ActionFields,
  ActionLook,
  ActionMenu,
  GeneralAction,
  GroupAction,
  RowAction,
  RowsAction,
  TableAction,
  TableActions,
};

/**
 * How an action shows: a label, an icon (in the text color), or both. An action without a label
 * needs a `tip`: its tooltip and accessible name. Its `variant` and `danger` (it destroys
 * something) are the button's; in a menu a `danger` one is a danger item.
 */
type ActionLook =
  | { label: TableText; icon?: IconContent; tip?: TableText }
  | { label?: undefined; icon: IconContent; tip: TableText };

/**
 * An action that needs no row, in the toolbar; not while rows are selected: the bar then has
 * only the actions on the selection. `pinned`: at the toolbar's very start.
 */
type GeneralAction = {
  type: 'general';
  key: string;
  variant?: ButtonVariant;
  danger?: boolean;
  contextMenu?: boolean;
  pinned?: boolean;
  onClick: () => void;
} & ActionLook;

/**
 * An action on one row: in the action column (`show: 'column'`, the default), in the toolbar while
 * exactly one row is selected (`'toolbar'`), or both. `default`: a double click on a row runs it.
 * `visible`: the rows it is there for.
 */
type RowAction<Row> = {
  type: 'singleRow';
  key: string;
  variant?: ButtonVariant;
  danger?: boolean;
  contextMenu?: boolean;
  onClick: (row: Row) => void;
  show?: 'column' | 'toolbar' | 'both';
  default?: boolean;
  visible?: (row: Row) => boolean;
} & ActionLook;

/** An action on the selected rows, in the toolbar while at least one is selected. */
type RowsAction<Row> = {
  type: 'multiRow';
  key: string;
  variant?: ButtonVariant;
  danger?: boolean;
  contextMenu?: boolean;
  onClick: (rows: readonly Row[]) => void;
} & ActionLook;

/** An action on a group of rows (`groupBy`), at the end of its header. */
type GroupAction<Row> = {
  type: 'group';
  key: string;
  variant?: ButtonVariant;
  danger?: boolean;
  contextMenu?: boolean;
  onClick: (group: RowGroup<Row>) => void;
} & ActionLook;

type TableAction<Row> = GeneralAction | RowAction<Row> | RowsAction<Row> | GroupAction<Row>;

/** A button with a list of actions. `chevron`: `false` for a "⋯" menu. */
type ActionMenu<Row> = {
  type: 'menu';
  key: string;
  variant?: ButtonVariant;
  danger?: boolean;
  chevron?: boolean;
  actions: readonly (TableAction<Row> | ActionSeparator)[];
} & ActionLook;

/**
 * The actions of a table, with their menus. A separator is a line between two actions that are
 * shown side by side in the toolbar, and in a row's context menu; it shows nowhere else, and not
 * at a start or an end.
 */
type TableActions<Row> = readonly (TableAction<Row> | ActionMenu<Row> | ActionSeparator)[];

/** An action without what its builder fills in (`generalAction(key, onClick, fields)`). */
type ActionFields<A> = A extends unknown ? Omit<A, 'type' | 'key' | 'onClick'> : never;
