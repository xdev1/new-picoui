import type { ColumnGroup, TableColumn } from '../../../api/elements/data-table/data-table.js';

export type { Layout, ResolvedColumn, ResolvedColumns };
export { createLayout, withoutHidden };

// A column whose header is its text now (the app's own, its translation, or its key made readable: `headers.ts`).
type ResolvedColumn<Row> = Omit<TableColumn<Row>, 'header'> & { header: string };

type ResolvedGroup<Row> = Omit<ColumnGroup<Row>, 'header' | 'columns'> & {
  header: string;
  columns: readonly ResolvedColumn<Row>[];
};

type ResolvedColumns<Row> = readonly (ResolvedColumn<Row> | ResolvedGroup<Row>)[];

type Leaf<Row> = {
  column: ResolvedColumn<Row>;
  grouped: boolean;
};

type Group = {
  header: string;
  start: number;
  span: number;
};

// The columns as the grid needs them: the leaves in their order, and the groups over them.
type Layout<Row> = {
  leaves: readonly Leaf<Row>[];
  groups: readonly Group[];
};

function createLayout<Row>(columns: ResolvedColumns<Row>): Layout<Row> {
  const leaves: Leaf<Row>[] = [];
  const groups: Group[] = [];

  for (const column of columns) {
    if (!('columns' in column)) {
      leaves.push({ column, grouped: false });
      continue;
    }

    if (column.columns.length === 0) {
      continue;
    }

    groups.push({ header: column.header, start: leaves.length, span: column.columns.length });

    for (const leaf of column.columns) {
      leaves.push({ column: leaf, grouped: true });
    }
  }

  return { leaves, groups };
}

// The columns without the hidden ones (the column menu). A group without a visible column is left out too.
function withoutHidden<Row>(columns: ResolvedColumns<Row>, hidden: ReadonlySet<string>): ResolvedColumns<Row> {
  if (hidden.size === 0) {
    return columns;
  }

  return columns.flatMap((column): (ResolvedColumn<Row> | ResolvedGroup<Row>)[] => {
    if (!('columns' in column)) {
      return hidden.has(column.key) ? [] : [column];
    }

    const children = column.columns.filter((leaf) => !hidden.has(leaf.key));

    return children.length === 0 ? [] : [{ ...column, columns: children }];
  });
}
