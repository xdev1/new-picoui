import type { ColumnWidths } from '../core/column-widths.js';
import { MAX_OPTIMAL_COLUMN_WIDTH, MIN_COLUMN_WIDTH } from '../core/column-widths.js';
import { withKey } from '../core/keys.js';

export { ColumnState };

// What it needs to know of a shown column.
type ColumnInfo = { key: string; resizable?: boolean | undefined };

type ColumnStateHost = {
  // The grid element (`role="table"`), to measure its header cells (`[data-column-key]`).
  grid: () => HTMLElement | null;
  changed: () => void;
};

// What the user changed about the columns: which are hidden (the column menu), and their widths (dragged, or
// "Optimize column widths"). Not kept after the table goes: a new one starts from the columns' own `hidden` and
// `width`.
class ColumnState {
  readonly #host: ColumnStateHost;

  #hidden: ReadonlySet<string>;

  #widths: ColumnWidths = {};

  constructor(host: ColumnStateHost, hidden: ReadonlySet<string>) {
    this.#host = host;
    this.#hidden = hidden;
  }

  get hidden(): ReadonlySet<string> {
    return this.#hidden;
  }

  get widths(): ColumnWidths {
    return this.#widths;
  }

  get hasResized(): boolean {
    return Object.keys(this.#widths).length > 0;
  }

  toggle(key: string, visible: boolean): void {
    this.#hidden = withKey(this.#hidden, key, !visible);
    this.#host.changed();
  }

  // A dragged column's width in pixels; `undefined` gives the column its own width back.
  resize(key: string, width: number | undefined): void {
    const { [key]: _old, ...rest } = this.#widths;

    this.#widths = width === undefined ? rest : { ...rest, [key]: { px: width, grow: false } };
    this.#host.changed();
  }

  // Fixes the columns that have no width of their own yet at what they are now (pixels), when a drag starts: the
  // others are `fr` tracks, which would share out the free width again with every step and change with the dragged
  // column. So only the dragged column changes (the table may become wider than its view).
  freeze(columns: readonly ColumnInfo[]): void {
    const measured = this.#measure(columns)
      .filter(({ column }) => this.#widths[column.key] === undefined)
      .map(({ column, width }) => [column.key, { px: Math.round(width), grow: false }] as const);

    this.#widths = { ...Object.fromEntries(measured), ...this.#widths };
    this.#host.changed();
  }

  reset(): void {
    this.#widths = {};
    this.#host.changed();
  }

  // Sets every resizable column to the width its content needs now: the grid is laid out once with `max-content`
  // tracks for the columns (`tracks` from `firstTrack` on are theirs), the header cells' widths are read, and the grid
  // goes back before anything is painted. Capped, and not narrower than a column can be made by hand. The columns then
  // grow to fill the view.
  optimize(columns: readonly ColumnInfo[], tracks: readonly string[], firstTrack: number): void {
    const grid = this.#host.grid();

    if (grid === null) {
      return;
    }

    const saved = grid.style.gridTemplateColumns;
    const isColumnTrack = (index: number) => index >= firstTrack && index < firstTrack + columns.length;

    grid.style.gridTemplateColumns = tracks.map((track, index) => (isColumnTrack(index) ? 'max-content' : track))
      .join(' ');

    const measured = this.#measure(columns)
      .filter(({ column }) => column.resizable !== false)
      .map(({ column, width }) => {
        const px = Math.round(Math.min(MAX_OPTIMAL_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)));

        return [column.key, { px, grow: true }] as const;
      });

    grid.style.gridTemplateColumns = saved;
    this.#widths = { ...this.#widths, ...Object.fromEntries(measured) };
    this.#host.changed();
  }

  // The header cell's width of every shown column.
  #measure(columns: readonly ColumnInfo[]) {
    const grid = this.#host.grid();

    return columns.flatMap((column) => {
      const header = [...(grid?.querySelectorAll<HTMLElement>('[data-column-key]') ?? [])]
        .find((cell) => cell.dataset['columnKey'] === column.key);

      return header === undefined ? [] : [{ column, width: header.getBoundingClientRect().width }];
    });
  }
}
