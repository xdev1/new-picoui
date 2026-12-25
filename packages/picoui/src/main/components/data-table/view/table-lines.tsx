/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */

import { Fragment, h } from '../../shared/vdom/vdom.js';
import type { RowGroupEntry } from '../core/grouping.js';
import type { ViewContext } from './context.js';
import { EditForm } from './edit-form.js';
import { ActionList, Content, flag, Icon, IconButton, isPresent, Tag } from './parts.js';

export { CellContent, formatValue, GroupCheckbox, GroupToggle, TableLines };

type Props<Row> = { context: ViewContext<Row> };

// The lines of the grid below the header: a new row's form, then the group headers and the rows. A line is one unit
// for moving rows (`data-line`): a group header, or a data row with its detail row and, while edited, its form.
function TableLines<Row>({ context }: Props<Row>) {
  const { view } = context;

  return (
    <>
      {view.edit?.isNew === true && <EditForm key={view.edit.key} context={context} edit={view.edit} />}
      {view.lines.map((line, lineIndex) => {
        if (line.type === 'group') {
          return line.group === undefined
            ? null
            : (
              <GroupLine
                key={`group:${line.group.key}:${line.segment}`}
                context={context}
                group={line.group}
                line={lineIndex}
              />
            );
        }

        const row = view.rows[line.index];

        return row === undefined
          ? null
          // The stripes start again in every group.
          : (
            <RowLine
              key={context.model.keyOf(row)}
              context={context}
              row={row}
              line={lineIndex}
              stripe={line.local % 2 === 0}
            />
          );
      })}
    </>
  );
}

type RowLineProps<Row> = Props<Row> & { row: Row; line: number; stripe: boolean };

// A data row, its detail row below it, and its edit form in its place while it is edited.
function RowLine<Row>({ context, row, line, stripe }: RowLineProps<Row>) {
  const { view, model, place, drag } = context;
  const { text, grid, selection } = view;
  const key = model.keyOf(row);
  const selected = model.selection.isSelected(key);
  const detail = model.detailOf(row);
  const expandable = isPresent(detail);
  const expanded = expandable && view.isExpanded(key);
  const edit = view.edit?.key === key ? view.edit : undefined;
  // While a row is edited, every row is blocked (the form is not); the others are faded.
  const otherEdited = view.edit !== undefined && edit === undefined;

  return (
    <div role="rowgroup" class="data-table__line" data-line={line}>
      <div
        role="row"
        class="data-table__row"
        data-row-key={key}
        inert={view.blocked}
        data-blocked={flag(otherEdited)}
        data-editing={flag(edit !== undefined)}
        data-selected={flag(selected)}
        data-stripe={flag(view.settings.striped && stripe)}
        aria-selected={selection === 'none' ? undefined : String(selected)}
        // Single selection has no control: the row itself is focusable.
        tabindex={selection === 'single' ? 0 : undefined}
      >
        {/* The handle is only active while rows can be moved (no search, no filters); its cell stays, so nothing shifts. */}
        {grid.hasHandleColumn && (
          <div
            role="cell"
            class="data-table__cell"
            data-meta={grid.metaEdges('handle')}
            data-control=""
            style={`inset-inline-start: ${grid.metaOffset('handle')};`}
          >
            <button
              type="button"
              class="data-table__drag-handle"
              aria-label={text('tableMoveRow', null)}
              aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
              inert={!view.canReorder}
              data-inactive={flag(!view.canReorder)}
              onpointerdown={(event: PointerEvent) => drag.start(event, line)}
              onkeydown={(event: KeyboardEvent) => drag.keyDown(event, line)}
            >
              <Icon name="grip" />
            </button>
          </div>
        )}
        {/* The free space of the selection cell is a click on its checkbox (see `listenToRows`). */}
        {grid.hasSelectionColumn && (
          <div
            role="cell"
            class="data-table__cell"
            data-meta={grid.metaEdges('selection')}
            data-select=""
            style={`inset-inline-start: ${grid.metaOffset('selection')};`}
          >
            <Tag
              of="checkbox"
              class="data-table__check"
              label={text(selected ? 'tableDeselectRow' : 'tableSelectRow', null)}
              checked={selected}
            />
          </div>
        )}
        {/* Not a control cell: its free space selects the row, like a data cell. */}
        {view.hasDetails && (
          <div
            role="cell"
            class="data-table__cell"
            data-meta={grid.metaEdges('details')}
            style={`inset-inline-start: ${grid.metaOffset('details')};`}
          >
            {expandable && (
              <span class="data-table__chevron" data-expanded={flag(expanded)} data-control="">
                <IconButton
                  icon="chevronRight"
                  tip={text(expanded ? 'tableCollapseDetails' : 'tableExpandDetails', null)}
                  expanded={expanded}
                  onclick={() => model.toggleDetails(key)}
                />
              </span>
            )}
          </div>
        )}
        {view.layout.leaves.map(({ column }) => (
          <div
            key={column.key}
            role="cell"
            class="data-table__cell"
            data-align={column.align}
            data-wrap={flag(column.wrap === true)}
          >
            <CellContent context={context} row={row} columnKey={column.key} />
          </div>
        ))}
        {view.hasActionColumn && (
          <div role="cell" class="data-table__cell" data-actions="" data-control="">
            <div class="data-table__row-actions">
              <ActionList
                items={view.rowActionsFor(row)}
                invoke={(action) => model.invokeForRow(row, action)}
                row
                look={view.settings.rowActionLook}
              />
            </div>
          </div>
        )}
      </div>
      {expanded && (
        <div
          role="row"
          class="data-table__detail-row"
          data-row-key={key}
          inert={view.blocked}
          data-blocked={flag(otherEdited)}
          data-selected={flag(selected)}
        >
          <div
            role="cell"
            class="data-table__detail-cell"
            data-detail=""
            style={`grid-column: ${grid.firstLeafColumn} / ${view.hasActionColumn ? grid.actionColumn : -1};`}
          >
            <Content content={detail} place={place} />
          </div>
          {/* Below the row's actions: empty, so the line before them runs on through the details. */}
          {view.hasActionColumn && (
            <div
              role="cell"
              class="data-table__detail-actions"
              data-actions=""
              style={`grid-column: ${grid.actionColumn};`}
            />
          )}
        </div>
      )}
      {edit !== undefined && <EditForm context={context} edit={edit} />}
    </div>
  );
}

type CellContentProps<Row> = Props<Row> & { row: Row; columnKey: string };

// A cell's content: what the column's `render` gives, else the row's value as text.
function CellContent<Row>({ context, row, columnKey }: CellContentProps<Row>) {
  const column = context.view.layout.leaves.find((leaf) => leaf.column.key === columnKey)?.column;

  if (column === undefined) {
    return null;
  }

  const rendered = context.model.cellOf(row, column);

  return rendered === undefined || typeof rendered === 'string'
    ? <span class="data-table__cell-text">{rendered ?? formatValue(row[column.key])}</span>
    : <Content content={rendered} place={context.place} />;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  return value instanceof Date ? value.toLocaleString() : String(value);
}

type GroupLineProps<Row> = Props<Row> & { group: RowGroupEntry<Row>; line: number };

// The header row of a group, over the whole width: a checkbox for its rows (`selectable-groups`, with multi
// selection; none for an empty group), then the button that collapses and expands it, and the group actions at its
// end, in the action column.
function GroupLine<Row>({ context, group, line }: GroupLineProps<Row>) {
  const { view, model } = context;
  const { grid } = view;
  const withActions = view.groupActions.length > 0;
  const toggleStart = view.selectableGroups ? grid.selectionColumn + 1 : 1;

  return (
    <div
      role="row"
      class="data-table__group-row"
      data-line={line}
      data-group-key={group.key}
      inert={view.blocked}
      data-blocked={flag(view.edit !== undefined)}
    >
      {view.selectableGroups && (
        <div
          role="cell"
          class="data-table__group-cell"
          style={`grid-column: 1 / span ${grid.selectionColumn};`}
          data-select-group=""
        >
          {group.rows.length > 0 && <GroupCheckbox context={context} group={group} />}
        </div>
      )}
      <div
        role="cell"
        class="data-table__group-cell"
        style={`grid-column: ${toggleStart} / ${withActions ? grid.actionColumn : -1};`}
      >
        <GroupToggle context={context} group={group} />
      </div>
      {withActions && (
        <div role="cell" class="data-table__group-cell" data-actions="" style={`grid-column: ${grid.actionColumn};`}>
          <div class="data-table__row-actions">
            <ActionList
              items={view.groupActions}
              invoke={(action) =>
                model.invokeForGroup(group, action)}
              row
              look={view.settings.rowActionLook}
            />
          </div>
        </div>
      )}
    </div>
  );
}

type GroupProps<Row> = Props<Row> & { group: RowGroupEntry<Row> };

// The checkbox of a group: all its rows of the page, or none.
function GroupCheckbox<Row>({ context, group }: GroupProps<Row>) {
  const { view, model } = context;
  const state = model.selection.stateOf(group.rows);

  return (
    <Tag
      of="checkbox"
      class="data-table__check"
      label={view.text(state === 'all' ? 'tableDeselectGroup' : 'tableSelectGroup', null)}
      checked={state === 'all'}
      indeterminate={state === 'some'}
      onchange={() => model.selection.selectRows(group.rows, state !== 'all')}
    />
  );
}

// The button of a group header that collapses and expands it: a caret and the group's content (`renderGroup`, else
// its key and the number of its rows; of the source's total, when the page shows only a part of the group). In the
// grid and in the cards alike.
function GroupToggle<Row>({ context, group }: GroupProps<Row>) {
  const { view, model, place } = context;
  const { text } = view;
  const collapsed = view.isGroupCollapsed(group.key);
  const shown = group.rows.length;

  return (
    <button
      type="button"
      class="data-table__group-toggle"
      aria-expanded={String(!collapsed)}
      onclick={() => model.toggleGroup(group.key)}
    >
      {/* A filled caret, not the chevron of the row details: a group hides or shows rows, not a row's content. */}
      <span class="data-table__caret" data-expanded={flag(!collapsed)}>
        <Icon name="caretRight" />
      </span>
      {view.renderGroup !== undefined
        ? <Content content={model.groupContentOf(group)} place={place} />
        : (
          <>
            <span class="data-table__group-label">{group.key === '' ? text('tableEmptyGroup', null) : group.key}</span>
            <span class="data-table__group-count">
              {group.total === undefined || group.total === shown
                ? text('tableGroupCount', { count: group.total ?? shown })
                : text('tableGroupPartial', { shown, total: group.total })}
            </span>
          </>
        )}
    </button>
  );
}
