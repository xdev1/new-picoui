import type { SelectionMode } from '../../../api/data-table/index.js';

export { RowSelection };

type RowSelectionHost<Row> = {
  mode: () => SelectionMode;
  // The rows of the page, in the order shown.
  rows: () => readonly Row[];
  keyOf: (row: Row) => string;
  // The selection changed: render, and tell the controller's listeners.
  changed: () => void;
};

// The selection of the page's rows: by click (like a file manager), Shift + click (a range from the anchor row),
// Ctrl/Cmd + click, the checkboxes (a row, a group, the page). It never spans pages: a new page clears it.
class RowSelection<Row> {
  readonly #host: RowSelectionHost<Row>;

  // The selected rows by their key, in the order they were selected.
  #selected: ReadonlyMap<string, Row> = new Map();

  // The same array until the selection changes.
  #rows: readonly Row[] = [];

  // The row clicked last: where a Shift + click starts its range.
  #anchor: string | undefined;

  constructor(host: RowSelectionHost<Row>) {
    this.#host = host;
  }

  get selectedRows(): readonly Row[] {
    return this.#rows;
  }

  get count(): number {
    return this.#selected.size;
  }

  isSelected(key: string): boolean {
    return this.#selected.has(key);
  }

  // The rows of the page: all selected, some, or none (the select-all checkbox, a group's checkbox).
  stateOf(rows: readonly Row[]): 'all' | 'some' | 'none' {
    const count = rows.filter((row) => this.#selected.has(this.#host.keyOf(row))).length;

    return count === 0 ? 'none' : count === rows.length ? 'all' : 'some';
  }

  clear(): void {
    this.#anchor = undefined;

    if (this.#selected.size > 0) {
      this.#set(new Map());
    }
  }

  // A row click: a plain click selects only this row (the anchor of Shift + click), Ctrl/Cmd + click toggles it,
  // Shift + click changes a range. So the first click of a double click already leaves the selection the double click
  // ends with.
  click(key: string, shift: boolean, toggle: boolean): void {
    if (this.#host.mode() === 'single' || (!shift && !toggle)) {
      this.selectOnly(key);
    } else {
      this.toggle(key, shift);
    }
  }

  // Multi mode: toggles the row, or with shift gives the range from the anchor row to this row the anchor's state.
  toggle(key: string, shift: boolean): void {
    const keys = this.#host.rows().map(this.#host.keyOf);
    const anchor = this.#anchor;
    const anchorIndex = anchor === undefined ? -1 : keys.indexOf(anchor);

    this.#anchor = key;

    if (shift && anchor !== undefined && anchor !== key && anchorIndex !== -1) {
      const index = keys.indexOf(key);
      const range = keys.slice(Math.min(anchorIndex, index), Math.max(anchorIndex, index) + 1);

      this.#include(range, this.#selected.has(anchor));
    } else {
      this.#include([key], !this.#selected.has(key));
    }
  }

  selectOnly(key: string): void {
    const row = this.#rowOf(key);

    this.#anchor = key;
    this.#set(row === undefined ? new Map() : new Map([[key, row]]));
  }

  // A checkbox of several rows (the page's, a group's): all of them, or none.
  selectRows(rows: readonly Row[], included: boolean): void {
    this.#include(rows.map(this.#host.keyOf), included);
  }

  // A new load, or a saved row: newer objects of selected rows are taken over.
  refresh(rows: readonly Row[]): void {
    const next = new Map(this.#selected);
    let changed = false;

    for (const row of rows) {
      const key = this.#host.keyOf(row);

      if (next.has(key) && next.get(key) !== row) {
        next.set(key, row);
        changed = true;
      }
    }

    if (changed) {
      this.#set(next);
    }
  }

  #include(keys: readonly string[], included: boolean): void {
    const next = new Map(this.#selected);

    for (const key of keys) {
      const row = this.#rowOf(key);

      if (included && row !== undefined) {
        next.set(key, row);
      } else {
        next.delete(key);
      }
    }

    this.#set(next);
  }

  #rowOf(key: string): Row | undefined {
    return this.#host.rows().find((row) => this.#host.keyOf(row) === key);
  }

  #set(selected: ReadonlyMap<string, Row>): void {
    this.#selected = selected;
    this.#rows = [...selected.values()];
    this.#host.changed();
  }
}
