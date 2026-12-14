export type { ColumnWidths };
export { MAX_OPTIMAL_COLUMN_WIDTH, MIN_COLUMN_WIDTH };

// The widths set by the user, by column key. A dragged column is fixed; an optimized one (`grow`) is at least as wide
// as its content and shares the free width with the other optimized ones, in proportion to its width, so the table
// keeps filling its view.
type ColumnWidths = Readonly<Record<string, { px: number; grow: boolean }>>;

// The narrowest a column can be made by hand or by "Optimize column widths", and the widest the latter makes one (a
// column with long texts would else take the whole table), in pixels.
const MIN_COLUMN_WIDTH = 64;
const MAX_OPTIMAL_COLUMN_WIDTH = 480;
