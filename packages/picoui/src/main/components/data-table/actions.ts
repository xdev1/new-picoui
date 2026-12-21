import type {
  ActionFields,
  GeneralAction,
  GroupAction,
  RowAction,
  RowGroup,
  RowsAction,
} from '../../api/elements/data-table/data-table.js';
import { buildAction } from './core/action-builders.js';

export { generalAction, groupAction, multiRowAction, singleRowAction };

// The builders of a table's actions: the key and the handler first, then the look and the rest. A handler's result
// (e.g. a promise) is ignored.

/** An action that needs no row: `generalAction('new', addUser, { label: 'New user', variant: 'primary' })`. */
function generalAction(key: string, onClick: () => unknown, fields: ActionFields<GeneralAction>): GeneralAction {
  return buildAction('general', key, onClick, fields);
}

/** An action on one row: `singleRowAction('edit', (user) => edit(user), { icon, tip: 'Edit' })`. */
function singleRowAction<Row>(
  key: string,
  onClick: (row: Row) => unknown,
  fields: ActionFields<RowAction<Row>>,
): RowAction<Row> {
  return buildAction('singleRow', key, onClick, fields);
}

/** An action on the selected rows: `multiRowAction('delete', (users) => remove(users), { label: 'Delete' })`. */
function multiRowAction<Row>(
  key: string,
  onClick: (rows: readonly Row[]) => unknown,
  fields: ActionFields<RowsAction<Row>>,
): RowsAction<Row> {
  return buildAction('multiRow', key, onClick, fields);
}

/** An action on a group of rows (`groupBy`): `groupAction('add', (group) => addTo(group.key), { label: 'Add' })`. */
function groupAction<Row>(
  key: string,
  onClick: (group: RowGroup<Row>) => unknown,
  fields: ActionFields<GroupAction<Row>>,
): GroupAction<Row> {
  return buildAction('group', key, onClick, fields);
}
