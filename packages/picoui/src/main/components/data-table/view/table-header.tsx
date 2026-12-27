/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { h } from '../../shared/vdom/vdom.js';
import { ColumnMenu, isColumnMenuInHeader } from './column-menu.js';
import { startColumnResize } from './column-resize.js';
import type { ViewContext } from './context.js';
import { flag, Icon, IconButton, Tag } from './parts.js';

export { TableHeader };

type Props<Row> = { context: ViewContext<Row> };

// The header row of the grid: the meta columns (the handle's empty cell, the select-all checkbox, the toggle of all
// details), the column groups over their columns (a second header line), the columns, and the action column's empty
// cell. A sortable column's header is a button; a resizable one has a handle at its end edge. The column menu is at
// the row's end where the toolbar would have nothing else (`isColumnMenuInHeader`): in the action column's cell,
// else in the last column's.
function TableHeader<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text, grid, layout, rows } = view;
  const twoLines = grid.headerRows === 2;
  const tall = twoLines ? 'grid-row: 1 / span 2;' : '';
  const selected = model.selection.stateOf(rows);
  const menu = isColumnMenuInHeader(context)
    ? (
      <span class="data-table__header-menu">
        <ColumnMenu context={context} />
      </span>
    )
    : undefined;

  return (
    <div
      role="row"
      class="data-table__header-row"
      data-groups={flag(twoLines)}
      data-controls={flag(view.rowsHaveControls)}
    >
      {grid.hasHandleColumn && (
        <div
          role="columnheader"
          class="data-table__header-cell"
          data-meta={grid.metaEdges('handle')}
          style={`${tall} inset-inline-start: ${grid.metaOffset('handle')};`}
        />
      )}
      {grid.hasSelectionColumn && (
        <div
          role="columnheader"
          class="data-table__header-cell"
          inert={view.blocked}
          data-meta={grid.metaEdges('selection')}
          style={`${tall} inset-inline-start: ${grid.metaOffset('selection')};`}
        >
          <Tag
            of="checkbox"
            class="data-table__check"
            label={text(selected === 'all' ? 'tableDeselectAll' : 'tableSelectAll', null)}
            disabled={rows.length === 0}
            checked={selected === 'all'}
            indeterminate={selected === 'some'}
            onchange={() => model.selection.selectRows(rows, selected !== 'all')}
          />
        </div>
      )}
      {view.hasDetails && (
        <div
          role="columnheader"
          class="data-table__header-cell"
          inert={view.blocked}
          data-meta={grid.metaEdges('details')}
          style={`${tall} inset-inline-start: ${grid.metaOffset('details')};`}
        >
          <span class="data-table__chevron" data-expanded={flag(view.allDetailsExpanded)}>
            <IconButton
              icon="chevronRight"
              tip={text(view.allDetailsExpanded ? 'tableCollapseAllDetails' : 'tableExpandAllDetails', null)}
              expanded={view.allDetailsExpanded}
              onclick={() => model.toggleAllDetails()}
            />
          </span>
        </div>
      )}
      {layout.groups.map((group) => (
        <div
          key={`group-${group.start}`}
          role="columnheader"
          class="data-table__header-cell"
          data-column-group=""
          inert={view.blocked}
          style={`grid-row: 1; grid-column: ${grid.firstLeafColumn + group.start} / span ${group.span};`}
        >
          <span class="data-table__header-text">{group.header}</span>
        </div>
      ))}
      {layout.leaves.map(({ column, grouped }, index) => {
        // A table whose rows are moved has no column sorting.
        const sortable = column.sortable === true && !view.reorderable;
        const direction = view.sort?.key === column.key ? view.sort.direction : undefined;
        const row = !twoLines ? '' : grouped ? 'grid-row: 2;' : 'grid-row: 1 / span 2;';

        return (
          <div
            key={column.key}
            role="columnheader"
            class="data-table__header-cell"
            inert={view.blocked}
            data-column-key={column.key}
            data-align={column.align}
            data-sorted={flag(direction !== undefined)}
            aria-sort={!sortable
              ? undefined
              : direction === 'asc'
              ? 'ascending'
              : direction === 'desc'
              ? 'descending'
              : 'none'}
            style={`${row} grid-column: ${grid.firstLeafColumn + index};`}
          >
            {sortable
              ? (
                <button
                  type="button"
                  class="data-table__sort-button"
                  data-tip={text(direction === 'asc' ? 'tableSortDesc' : 'tableSortAsc', null)}
                  onclick={() => model.sortBy(column.key)}
                >
                  <span class="data-table__header-text">{column.header}</span>
                  <Icon name={direction === 'asc' ? 'arrowUp' : direction === 'desc' ? 'arrowDown' : 'sortHeads'} />
                </button>
              )
              : <span class="data-table__header-text">{column.header}</span>}
            {column.resizable !== false && <ColumnResizer context={context} columnKey={column.key} />}
            {!view.hasActionColumn && index === layout.leaves.length - 1 && menu}
          </div>
        );
      })}
      {view.hasActionColumn && (
        <div role="columnheader" class="data-table__header-cell" data-actions="" style={tall}>
          {menu}
        </div>
      )}
    </div>
  );
}

type ColumnResizerProps<Row> = Props<Row> & { columnKey: string };

// The handle at the end edge of a column header: drag it to set the column's width (pixels), double-click to give the
// column its own width back. Pointer only and hidden from assistive technology: a labeled handle would become part of
// the header's accessible name.
function ColumnResizer<Row>({ context, columnKey }: ColumnResizerProps<Row>) {
  const { view, model } = context;

  return (
    <span
      class="data-table__resizer"
      aria-hidden="true"
      onpointerdown={(event: PointerEvent) =>
        startColumnResize(event, model.columns, columnKey, view.layout.leaves.map(({ column }) => column))}
      ondblclick={() => model.columns.resize(columnKey, undefined)}
    />
  );
}
