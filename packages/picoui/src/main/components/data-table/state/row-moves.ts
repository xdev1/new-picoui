import type { ReorderRows } from '../../../api/elements/data-table/data-table.js';
import type { Segment, SegmentMove } from '../core/grouping.js';
import { flatRows } from '../core/grouping.js';

export type { MovedRows };
export { RowMoves };

// The runs of the page (see `grouping.ts`) as the user moved its rows, with the changes of the groups' totals, until
// the next load (then the source's order counts again).
type MovedRows<Row> = { segments: readonly Segment<Row>[]; deltas: ReadonlyMap<string, number> };

type RowMovesHost<Row> = {
  reorder: () => ReorderRows<Row> | undefined;
  // A failed save: the page is loaded again (the source's order is the truth).
  saveFailed: () => void;
  changed: () => void;
};

// Moving rows (`reorder`): at once on the screen, then `reorder` saves the move. The saves run one after the other (a
// move never overtakes the one before it); a failed one is logged.
class RowMoves<Row> {
  readonly #host: RowMovesHost<Row>;

  #moved: MovedRows<Row> | undefined;

  #saving: Promise<void> = Promise.resolve();

  constructor(host: RowMovesHost<Row>) {
    this.#host = host;
  }

  get moved(): MovedRows<Row> | undefined {
    return this.#moved;
  }

  // Applies a move (`plan`, made from `segments`). `grouped`: the table has `groupBy`, so a row may change its group.
  // Gives the groups whose caret changes with it: one the row leaves empty collapses (nothing left to show), a
  // collapsed empty one it lands in expands (the row is its only content). A group that has rows keeps its state, also
  // a collapsed one the row lands in: opening a long list would push everything down.
  move(
    plan: SegmentMove<Row>,
    segments: readonly Segment<Row>[],
    grouped: boolean,
  ): { collapse: string | undefined; expand: string | undefined } {
    const rows = flatRows(plan.segments);
    const origin = grouped ? segments.find((segment) => segment.rows.includes(plan.row))?.key : undefined;
    const deltas = new Map(this.#moved?.deltas);
    const changesGroup = origin !== plan.group;

    const rowsIn = (key: string) =>
      segments.filter((segment) => segment.key === key).reduce((sum, segment) => sum + segment.rows.length, 0);

    if (changesGroup && origin !== undefined) {
      deltas.set(origin, (deltas.get(origin) ?? 0) - 1);
    }

    if (changesGroup && plan.group !== undefined) {
      deltas.set(plan.group, (deltas.get(plan.group) ?? 0) + 1);
    }

    this.#moved = { segments: plan.segments, deltas };
    this.#host.changed();

    // The neighbors on the page (in the order of the source, rows of collapsed groups included).
    const saved = { row: plan.row, group: plan.group, after: rows[plan.index - 1], before: rows[plan.index + 1] };

    this.#saving = this.#saving
      .then(() => this.#host.reorder()?.(saved))
      .catch((error: unknown) => {
        console.error(error);
        this.#host.saveFailed();
      });

    return {
      collapse: changesGroup && origin !== undefined && rowsIn(origin) === 1 ? origin : undefined,
      expand: changesGroup && plan.group !== undefined && rowsIn(plan.group) === 0 ? plan.group : undefined,
    };
  }

  // A new load brings the order of the source (moved rows included, once saved).
  reset(): void {
    this.#moved = undefined;
  }

  // The saved row of an edit in place of the old one.
  replaceRows(swap: (rows: readonly Row[]) => readonly Row[]): void {
    if (this.#moved !== undefined) {
      const segments = this.#moved.segments.map((segment) => ({ ...segment, rows: swap(segment.rows) }));

      this.#moved = { ...this.#moved, segments };
    }
  }

  // A created row first on the page.
  insertRow(created: Row): void {
    const [first, ...others] = this.#moved?.segments ?? [];

    if (this.#moved !== undefined && first !== undefined) {
      this.#moved = { ...this.#moved, segments: [{ ...first, rows: [created, ...first.rows] }, ...others] };
    }
  }
}
