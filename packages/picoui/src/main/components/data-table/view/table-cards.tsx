/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */

import { Fragment, h } from '../../shared/vdom/vdom.js';
import type { RowGroupEntry } from '../core/grouping.js';
import type { ViewContext } from './context.js';
import { EditForm } from './edit-form.js';
import { ActionList, Content, flag, IconButton, isPresent, Tag } from './parts.js';
import { CellContent, formatValue, GroupCheckbox, GroupToggle } from './table-lines.js';

export { TableCards };

type Props<Row> = { context: ViewContext<Row> };

// The rows as cards (a narrow table, or `layout="cards"`): a new row's form, then the group headers and the cards.
function TableCards<Row>({ context }: Props<Row>) {
  const { view, model } = context;

  return (
    <>
      {view.edit?.isNew === true && <EditForm key={view.edit.key} context={context} edit={view.edit} />}
      {view.lines.map((line) => {
        if (line.type === 'group') {
          return line.group === undefined
            ? null
            : <CardGroup key={`group:${line.group.key}:${line.segment}`} context={context} group={line.group} />;
        }

        const row = view.rows[line.index];

        return row === undefined ? null : <Card key={model.keyOf(row)} context={context} row={row} />;
      })}
    </>
  );
}

type CardProps<Row> = Props<Row> & { row: Row };

// A row as a card. On top a bar with the selection (its free space is a click on the checkbox, like the selection
// cell), the details toggle and the row actions; then one line per shown column with a value (an empty text has no
// line), its header as the label and its content as in a cell; the row details at the end. A bar of the actions
// alone is the card's last line: on top it would read as part of the card before. The same row click, double click, context menu and selection as a
// grid row (the card is the row: the label, the value and the bar are its direct children, so their free space
// selects). The edited row is its form.
function Card<Row>({ context, row }: CardProps<Row>) {
  const { view, model, place } = context;
  const { text, grid, selection } = view;
  const key = model.keyOf(row);

  if (view.edit?.key === key) {
    return <EditForm context={context} edit={view.edit} />;
  }

  const selected = model.selection.isSelected(key);
  const detail = model.detailOf(row);
  const expandable = isPresent(detail);
  const expanded = expandable && view.isExpanded(key);
  const actions = view.rowActionsFor(row);
  const withControls = grid.hasSelectionColumn || expandable;

  const columns = view.layout.leaves.filter(({ column }) =>
    (model.cellOf(row, column) ?? formatValue(row[column.key])) !== ''
  );

  const actionList = (
    <div class="data-table__row-actions">
      <ActionList
        items={actions}
        invoke={(action) => model.invokeForRow(row, action)}
        row
        look={view.settings.rowActionLook}
      />
    </div>
  );

  return (
    <div
      role="listitem"
      class="data-table__card"
      data-row-key={key}
      data-selected={flag(selected)}
      inert={view.blocked}
      data-blocked={flag(view.edit !== undefined)}
      aria-selected={selection === 'none' ? undefined : String(selected)}
      tabindex={selection === 'single' ? 0 : undefined}
    >
      {withControls && (
        <div class="data-table__card-bar" data-control="">
          {grid.hasSelectionColumn && (
            <span class="data-table__card-select" data-select="">
              <Tag
                of="checkbox"
                class="data-table__check"
                label={text(selected ? 'tableDeselectRow' : 'tableSelectRow', null)}
                checked={selected}
              />
            </span>
          )}
          {expandable && (
            <span class="data-table__chevron" data-expanded={flag(expanded)}>
              <IconButton
                icon="chevronRight"
                tip={text(expanded ? 'tableCollapseDetails' : 'tableExpandDetails', null)}
                expanded={expanded}
                onclick={() => model.toggleDetails(key)}
              />
            </span>
          )}
          <span class="data-table__spacer" />
          {actionList}
        </div>
      )}
      {columns.map(({ column }) => (
        <>
          <span key={`label:${column.key}`} class="data-table__card-label">{column.header}</span>
          <div key={`value:${column.key}`} class="data-table__card-value" data-wrap={flag(column.wrap === true)}>
            <CellContent context={context} row={row} columnKey={column.key} />
          </div>
        </>
      ))}
      {!withControls && actions.length > 0 && (
        <div class="data-table__card-bar" data-actions-only="" data-control="">
          {actionList}
        </div>
      )}
      {expanded && (
        <div class="data-table__card-detail" data-detail="">
          <Content content={detail} place={place} />
        </div>
      )}
    </div>
  );
}

type CardGroupProps<Row> = Props<Row> & { group: RowGroupEntry<Row> };

// A group header between the cards: its checkbox (`selectable-groups`), the toggle, its group actions.
function CardGroup<Row>({ context, group }: CardGroupProps<Row>) {
  const { view, model } = context;

  return (
    <div role="listitem" class="data-table__card-group" data-group-key={group.key} inert={view.blocked}>
      {view.selectableGroups && group.rows.length > 0 && <GroupCheckbox context={context} group={group} />}
      <GroupToggle context={context} group={group} />
      {view.groupActions.length > 0 && (
        <div class="data-table__row-actions">
          <ActionList
            items={view.groupActions}
            invoke={(action) => model.invokeForGroup(group, action)}
            row
            look={view.settings.rowActionLook}
          />
        </div>
      )}
    </div>
  );
}
