import type { GeneralAction, RowAction, RowsAction } from '../../../../../main/react/index.js';
import { generalAction, multiRowAction, singleRowAction } from '../../../../../main/react/index.js';
import { ICON_IMAGES } from '../micro-app/icons.js';
import { useTexts } from '../micro-app/use-texts.js';
import type { TableActionOptions } from './api/table.js';

export { useTableActions };

// A label replaces the standard tip (a tip of its own stays).
const look = (label: string | undefined, tip: string) => (label === undefined ? { tip } : { label });

/**
 * The standard actions of a micro-app's tables, built on the data table's builders (`singleRowAction` and the like,
 * also for a table's other actions): "New …" (primary, the plus icon), "Open" (the default action, in the action
 * column), "Edit" (in the action column and the toolbar) and "Delete" (danger, on the selected rows). Their texts
 * follow the language, so the builders come from a hook. An `onClick` may return a promise.
 */
function useTableActions() {
  const { text } = useTexts();

  return {
    newAction: (
      label: string,
      onClick: () => unknown,
      { key = 'new', ...options }: Pick<TableActionOptions, 'key' | 'contextMenu'> = {},
    ): GeneralAction => generalAction(key, onClick, { label, icon: ICON_IMAGES.add, variant: 'primary', ...options }),

    openAction: <Row,>(
      onClick: (row: Row) => unknown,
      { key = 'open', label, ...options }: TableActionOptions<Row> = {},
    ): RowAction<Row> =>
      singleRowAction(key, onClick, {
        icon: ICON_IMAGES.open,
        ...look(label, text('tableOpen')),
        show: 'column',
        default: true,
        ...options,
      }),

    editAction: <Row,>(
      onClick: (row: Row) => unknown,
      { key = 'edit', label, ...options }: TableActionOptions<Row> = {},
    ): RowAction<Row> =>
      singleRowAction(key, onClick, {
        icon: ICON_IMAGES.edit,
        ...look(label, text('tableEdit')),
        show: 'both',
        ...options,
      }),

    deleteAction: <Row,>(
      onClick: (rows: readonly Row[]) => unknown,
      { key = 'delete', label, ...options }: Pick<TableActionOptions, 'key' | 'label' | 'contextMenu'> = {},
    ): RowsAction<Row> =>
      multiRowAction(key, onClick, {
        label: label ?? text('tableDelete'),
        icon: ICON_IMAGES.remove,
        variant: 'danger',
        ...options,
      }),
  };
}
