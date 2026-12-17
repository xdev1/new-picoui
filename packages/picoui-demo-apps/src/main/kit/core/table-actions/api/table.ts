export type { TableActionOptions };

/** The options of the standard actions (`useTableActions`). */
type TableActionOptions<Row = never> = {
  /** The action's key (default: its kind, e.g. `edit`). */
  key?: string;
  /** A label in place of the standard tip. */
  label?: string;
  tip?: string;
  show?: 'column' | 'toolbar' | 'both';
  default?: boolean;
  contextMenu?: boolean;
  visible?: (row: Row) => boolean;
};
