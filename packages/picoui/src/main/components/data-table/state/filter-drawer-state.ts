import type { FilterValue, SavedFilters } from '../../../api/elements/data-table/data-table.js';
import { sameValue, withoutKey } from '../core/filters.js';

export type { Filters, SaveFilterForm };
export { DRAWER_CLOSE_MS, FilterDrawerState };

// How long the drawer takes to be covered up again (the stylesheet's transition): then it is removed.
const DRAWER_CLOSE_MS = 250;

type Filters = Readonly<Record<string, FilterValue>>;

// The name field of "Save as…": what is typed, "Share", whether it is being saved, and the message of a failed save.
type SaveFilterForm = { name: string; shared: boolean; saving: boolean; error: string | undefined };

type FilterDrawerHost = {
  // The applied filters.
  filters: () => Filters;
  apply: (filters: Filters) => void;
  savedFilters: () => SavedFilters | undefined;
  saveFailedText: () => string;
  changed: () => void;
};

// The filter drawer: whether it is open, and its draft. Everything changed in it is a draft, which starts with the
// applied filters on every opening; "Apply" applies it, all filters at once.
class FilterDrawerState {
  readonly #host: FilterDrawerHost;

  #open = false;

  // Closed, but still being covered up (its animation): gone for the user already.
  #closing = false;

  #closeTimer: ReturnType<typeof setTimeout> | undefined;

  // Two columns of filters, because one would scroll: decided once per opening (`undefined` until then), so it never
  // switches while the drawer is open.
  #twoColumns: boolean | undefined;

  #draft: Filters = {};

  // The filter to focus when it opens (a pill was clicked), else the first one.
  #focusKey: string | undefined;

  // Counts the changes of each filter's value that came from outside its own control (Reset, Clear, a saved filter):
  // an app's own filter control is made again for it.
  #revisions: Readonly<Record<string, number>> = {};

  #openings = 0;

  #saveForm: SaveFilterForm | undefined;

  constructor(host: FilterDrawerHost) {
    this.#host = host;
  }

  get isOpen(): boolean {
    return this.#open;
  }

  get isClosing(): boolean {
    return this.#closing;
  }

  get twoColumns(): boolean | undefined {
    return this.#twoColumns;
  }

  get draft(): Filters {
    return this.#draft;
  }

  get focusKey(): string | undefined {
    return this.#focusKey;
  }

  // The draft differs from the applied filters.
  get isChanged(): boolean {
    return !sameValue(this.#draft, this.#host.filters());
  }

  get saveForm(): SaveFilterForm | undefined {
    return this.#saveForm;
  }

  // Tells one state of an app's own filter control from the next: a new one per opening and per change from outside.
  revisionOf(key: string): string {
    return `${this.#openings}-${this.#revisions[key] ?? 0}`;
  }

  open(focusKey?: string): void {
    clearTimeout(this.#closeTimer);
    this.#open = true;
    this.#closing = false;
    this.#twoColumns = undefined;
    this.#openings += 1;
    this.#focusKey = focusKey;
    this.#draft = this.#host.filters();
    this.#revisions = {};
    this.#saveForm = undefined;
    this.#host.changed();
  }

  // Closes it; the draft is dropped. It stays for its closing animation, then goes.
  close(): void {
    if (this.#open) {
      this.#open = false;
      this.#closing = true;
      this.#saveForm = undefined;
      this.#host.changed();

      this.#closeTimer = setTimeout(() => {
        this.#closing = false;
        this.#host.changed();
      }, DRAWER_CLOSE_MS);
    }
  }

  // The table goes: nothing more to report.
  dispose(): void {
    clearTimeout(this.#closeTimer);
  }

  // One column of filters, or two (see `twoColumns`): the element measures it when the drawer has opened.
  layOut(twoColumns: boolean): void {
    if (this.#open && this.#twoColumns === undefined) {
      this.#twoColumns = twoColumns;

      if (twoColumns) {
        this.#host.changed();
      }
    }
  }

  apply(): void {
    const draft = this.#draft;

    this.close();
    this.#host.apply(draft);
  }

  // A filter's own control changed its value (`undefined`: no filter).
  change(key: string, value: FilterValue | undefined): void {
    this.#draft = value === undefined ? withoutKey(this.#draft, key) : { ...this.#draft, [key]: value };
    this.#host.changed();
  }

  // The draft as a whole, from outside the filters' controls: Reset (the applied filters), Clear (none), a saved filter.
  load(filters: Filters): void {
    const keys = new Set([...Object.keys(this.#draft), ...Object.keys(filters)]);
    const changed = [...keys].filter((key) => !sameValue(this.#draft[key], filters[key]));

    this.#revisions = {
      ...this.#revisions,
      ...Object.fromEntries(changed.map((key) => [key, (this.#revisions[key] ?? 0) + 1])),
    };
    this.#draft = filters;
    this.#host.changed();
  }

  // "Save as…": the name field opens (`undefined` closes it).
  nameFilter(form: Pick<SaveFilterForm, 'name' | 'shared'> | undefined): void {
    this.#saveForm = form === undefined ? undefined : { ...form, saving: false, error: undefined };
    this.#host.changed();
  }

  // Saves the draft (not the applied filters) under the typed name, by the app's `save`: the app decides what a name
  // that exists already means. A rejection keeps the field and shows the message.
  async saveFilter(): Promise<void> {
    const form = this.#saveForm;
    const saved = this.#host.savedFilters();
    const name = form?.name.trim() ?? '';

    if (
      form === undefined || saved === undefined || form.saving || name === '' || Object.keys(this.#draft).length === 0
    ) {
      return;
    }

    this.#saveForm = { ...form, saving: true, error: undefined };
    this.#host.changed();

    try {
      await saved.save(name, this.#draft, { shared: saved.sharing === true && form.shared });
      this.#saveForm = undefined;
    } catch (error) {
      const message = error instanceof Error && error.message !== '' ? error.message : this.#host.saveFailedText();

      this.#saveForm = { ...form, saving: false, error: message };
    }

    this.#host.changed();
  }
}
