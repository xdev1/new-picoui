import type { CreateRow, SaveRow } from '../../../api/elements/data-table/data-table.js';

export type { RowEdit };
export { RowEditState };

// The row in edit mode (the controller's `editRow`, saved with `saveRow`), or a new row (`addRow`, saved with
// `createRow`, `isNew`): its row object (the template of a new one) and its draft, whether the draft is being saved,
// and the message of a failed save. `id` tells one edit from the next. A new row has a key of its own until it is
// saved.
type RowEdit<Row> = {
  id: number;
  key: string;
  isNew: boolean;
  row: Row;
  draft: Row;
  saving: boolean;
  error: string | undefined;
};

type RowEditHost<Row> = {
  saveRow: () => SaveRow<Row> | undefined;
  createRow: () => CreateRow<Row> | undefined;
  // Whether the form has a field at all.
  hasFields: () => boolean;
  // The rows of the page.
  rows: () => readonly Row[];
  keyOf: (row: Row) => string;
  // No edit starts meanwhile (a load, the open filters).
  blocked: () => boolean;
  // Whether the form's fields are valid; each invalid one shows its message.
  validate: () => boolean;
  // The message of a failed save without one of its own.
  saveFailedText: () => string;
  // The saved row takes the place of the row on the page; a created one comes first on it.
  replaceRow: (key: string, row: Row) => void;
  insertRow: (row: Row) => void;
  changed: () => void;
};

// Editing a row in a form inside the table, and adding one. One row at a time; meanwhile the rest of the table is
// blocked. Editing needs `saveRow`, a new row `createRow`, and both at least one field.
class RowEditState<Row> {
  readonly #host: RowEditHost<Row>;

  #edit: RowEdit<Row> | undefined;

  #lastId = 0;

  constructor(host: RowEditHost<Row>) {
    this.#host = host;
  }

  get current(): RowEdit<Row> | undefined {
    return this.#edit;
  }

  // Puts a row of the page into edit mode (it is found there by its key): its draft starts as the row.
  editRow(row: Row): void {
    const key = this.#host.keyOf(row);
    const shown = this.#host.rows().find((candidate) => this.#host.keyOf(candidate) === key);

    if (this.#host.saveRow() !== undefined && this.#canStart() && shown !== undefined) {
      this.#start(key, false, shown);
    }
  }

  // A new row at the top of the page, with its form open: its draft starts as the template.
  addRow(template: Row): void {
    if (this.#host.createRow() !== undefined && this.#canStart()) {
      this.#start(`new-row-${this.#lastId + 1}`, true, template);
    }
  }

  // An editor changes the draft (not while it is saved). A change takes the message of a failed save away.
  change(patch: Partial<Row>): void {
    if (this.#edit !== undefined && !this.#edit.saving) {
      this.#set({ ...this.#edit, draft: { ...this.#edit.draft, ...patch }, error: undefined });
    }
  }

  cancel(): void {
    if (this.#edit !== undefined && !this.#edit.saving) {
      this.#set(undefined);
    }
  }

  // A new load brings other rows: the form closes, its draft is dropped.
  drop(): void {
    if (this.#edit !== undefined) {
      this.#set(undefined);
    }
  }

  // Saves the draft: `saveRow` gets the row and the draft; for a new row, `createRow` the draft. Without a change, an
  // edited row just leaves edit mode (a new one is always created). A rejection keeps the form open, with the message
  // of the error.
  save(): void {
    const edit = this.#edit;

    if (edit === undefined || edit.saving) {
      return;
    }

    const save = this.#host.saveRow();
    const create = this.#host.createRow();
    const keys = Object.keys(edit.draft as object) as (keyof Row)[];
    const unchanged = keys.every((key) => Object.is(edit.draft[key], edit.row[key]));

    if (edit.isNew ? create === undefined : save === undefined || unchanged) {
      this.#set(undefined);

      return;
    }

    if (!this.#host.validate()) {
      return;
    }

    this.#set({ ...edit, saving: true, error: undefined });

    Promise.resolve()
      .then(() => (edit.isNew ? create?.(edit.draft) : save?.(edit.row, edit.draft)))
      .then(
        (saved) => {
          // A save that ends after its edit was dropped changes nothing.
          if (this.#edit?.id !== edit.id) {
            return;
          }

          this.#edit = undefined;

          if (edit.isNew) {
            this.#host.insertRow(saved ?? edit.draft);
          } else {
            this.#host.replaceRow(edit.key, saved ?? edit.draft);
          }

          this.#host.changed();
        },
        (error: unknown) => {
          if (this.#edit?.id === edit.id) {
            const message = error instanceof Error && error.message !== ''
              ? error.message
              : this.#host.saveFailedText();

            this.#set({ ...this.#edit, saving: false, error: message });
          }
        },
      );
  }

  #canStart(): boolean {
    return this.#host.hasFields() && !this.#host.blocked() && this.#edit === undefined;
  }

  #start(key: string, isNew: boolean, row: Row): void {
    this.#lastId += 1;
    this.#set({ id: this.#lastId, key, isNew, row, draft: row, saving: false, error: undefined });
  }

  #set(edit: RowEdit<Row> | undefined): void {
    this.#edit = edit;
    this.#host.changed();
  }
}
