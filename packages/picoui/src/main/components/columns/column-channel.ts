export type { ColumnSource, ColumnsOwner };
export { columnCount, syncColumn };

// What a columns element and its columns say to each other (no entry exports the symbols). A column knows no tag: its
// parent is a columns element when it has `[columnCount]`, and that one tells its columns each change of the count by
// `[syncColumn]`.
const columnCount = Symbol('columnCount');

const syncColumn = Symbol('syncColumn');

type ColumnsOwner = { [columnCount]: () => number };

type ColumnSource = { [syncColumn]: () => void };
