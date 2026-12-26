import { css, html, LitElement, nothing, render as renderInto } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

import type {
  AppFrameCrumb,
  AppFrameNavigateDetail,
  MenuEntry,
  TableActions,
  TableColumn,
  TableController,
  TreeViewNode,
} from 'picoui';
import {
  createDataTableController,
  DialogsController,
  generalAction,
  localPage,
  multiRowAction,
  singleRowAction,
  ToastsController,
} from 'picoui';
import 'picoui/app-frame';
import 'picoui/button';
import 'picoui/data-table';
import 'picoui/form-actions';
import 'picoui/form-layout';
import 'picoui/menu-button';
import 'picoui/page-header';
import 'picoui/split-panel';
import 'picoui/status-view';
import 'picoui/text-field';
import 'picoui/tree-view';
import 'pico-tiptap/rich-text-editor';

import type { AppHost, AppManifest } from '../../src/main/apps.js';
import { cards } from './cards.js';
import { icons } from './icons.js';

export { cards, manifest, NotesApp as element };

const manifest: AppManifest = {
  id: 'notes',
  name: 'Notes',
  description: 'Notes that the members of a workspace share, in categories.',
  icon: icons.app,
};

/** The tree's top node: the notes without a category. Its place is `''`. */
const TOP = 'top';
const TOP_NAME = 'All categories';

/** How many notes "Recent" lists. */
const RECENT_COUNT = 50;

// Where the width of the tree is kept, on this device.
const TREE_WIDTH_KEY = 'app-desk-notes-tree-width';

type View = 'notes' | 'recent' | 'favorites' | 'trash';

const views: readonly { id: View; label: string; icon: string; lead: string; empty: string }[] = [
  {
    id: 'notes',
    label: 'Notes',
    icon: icons.notes,
    lead: 'The notes of this category.',
    empty: 'No notes here yet',
  },
  {
    id: 'recent',
    label: 'Recent',
    icon: icons.recent,
    lead: 'The notes changed last, from every category.',
    empty: 'No notes yet',
  },
  {
    id: 'favorites',
    label: 'Favorites',
    icon: icons.favorites,
    lead: 'The notes you marked.',
    empty: 'No favorites yet',
  },
  {
    id: 'trash',
    label: 'Trash',
    icon: icons.trash,
    lead: 'What was deleted, to restore or to delete for good.',
    empty: 'The trash is empty',
  },
];

/** A row of the table `notes_categories`. */
type Category = {
  id: string;
  parent: string | null;
  name: string;
};

/** A row of the table `notes_notes`. */
type Note = {
  id: string;
  category: string | null;
  /** Its author's profile; none: the account is gone. */
  author: { user_id: string; name: string } | null;
  title: string;
  /** Formatted: the rich text editor's HTML. */
  text: string;
  /** Not of the table: `text` without its markup, a line per paragraph; what the table shows and searches. */
  plain: string;
  updated_at: string;
  /** In the trash since then; `null`: not deleted. */
  deleted_at: string | null;
};

/** A note's text without its markup: the text of each block (a paragraph, a heading, a list's item), a line each. */
function plainOf(html: string): string {
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  const blocks = [...body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, pre')];

  return blocks.length === 0 ? body.textContent : blocks.map((block) => block.textContent).join('\n');
}

/**
 * Notes: a workspace's notes. Its views: "Notes" (the categories as a tree, the chosen category's notes in a list
 * beside it and the chosen note to edit), "Recent", "Favorites" (each user's own) and "Trash".
 */
class NotesApp extends LitElement {
  static override properties = {
    host: { attribute: false },
    view: { state: true },
    categories: { state: true },
    notes: { state: true },
    favorites: { state: true },
    category: { state: true },
    selected: { state: true },
    error: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100%;
    }

    /* Not the host: the shell's rule for an app's element comes before the app's own for its host. */
    ui-app-frame {
      height: 100%;
    }

    .icon {
      display: block;
      width: 1.25em;
      height: 1.25em;
      background: currentcolor;
      mask: center / contain no-repeat;
    }

    ui-button .icon {
      width: 1.1em;
      height: 1.1em;
    }

    .page {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      container: notes-page / inline-size;
    }

    .tree-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-block-end: 0.25rem;
      padding-inline-start: 0.4rem;
    }

    .caption {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      opacity: 0.65;
    }

    /* The split panel's first pane, which scrolls; its divider is the line beside it. */
    .tree {
      padding: 0 1rem 1rem 0;
    }

    .content {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      box-sizing: border-box;
      min-width: 0;
      height: 100%;
      min-height: 0;
      padding: 0 0 1rem 1.25rem;
    }

    .page:not([data-view='notes']) .content {
      padding-inline-start: 0;
    }

    /* The view's notes, a table; hidden while one of them is open. */
    ui-data-table {
      flex: 1 1 0;
      min-height: 0;
    }

    ui-data-table[hidden] {
      display: none;
    }

    /* The editor fills the detail's height: the text takes what the title and the buttons leave, and scrolls. */
    .editor {
      padding-block-start: 0.5rem;
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      min-height: 0;
      box-sizing: border-box;
    }

    .editor ui-form-layout {
      flex: 1 1 0;
      min-height: 0;
      grid-template-rows: auto minmax(0, 1fr) auto;
    }

    .editor ui-rich-text-editor::part(frame) {
      flex: 1 1 0;
      min-height: 0;
    }

    /* What is done with the open note, beside the form's own buttons: subtle buttons close together, one group. */
    .note-actions {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 1px;
    }

    .facts {
      margin-block-end: 1rem;
      font-size: 0.875rem;
      opacity: 0.7;
    }

    .deleted h3 {
      margin: 0 0 0.5rem;
      font-size: 1.125rem;
    }

    .deleted ui-rich-text-editor {
      margin-block-end: 1rem;
    }

    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    /* The way to the categories while their tree is not shown. */
    .narrow-only {
      display: none;
    }

    @container notes-page (max-width: 52rem) {
      .narrow-only {
        display: inline-flex;
      }

      /* The header's secondary buttons are their icons: its actions are one line. */
      ui-button[variant='secondary'] .label {
        display: none;
      }

      /* The split panel shows only the content there. */
      .content {
        padding-inline-start: 0;
      }
    }
  `;

  /** Set by the shell before the element is connected. */
  declare host: AppHost | null;
  declare view: View;
  declare categories: readonly Category[];
  /** Every note of the tenant, also those in the trash, the one changed last first. */
  declare notes: readonly Note[];
  /** The ids of the user's favorite notes. */
  declare favorites: ReadonlySet<string>;
  /** The id of the category shown in "Notes"; `''`: the top. */
  declare category: string;
  /** The id of the note shown; `''`: none. */
  declare selected: string;
  declare error: string;

  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  /** A table per view: each keeps its own search and sorting. */
  readonly #tables: Readonly<Record<View, TableController<Note>>> = {
    notes: this.#tableOf('notes'),
    recent: this.#tableOf('recent'),
    favorites: this.#tableOf('favorites'),
    trash: this.#tableOf('trash'),
  };

  /** The places the user was at, to step back and forward through, and where in them the app is. */
  #trail: readonly { view: View; category: string; selected: string }[] = [];
  #at = -1;

  constructor() {
    super();

    this.host = null;
    this.view = 'notes';
    this.categories = [];
    this.notes = [];
    this.favorites = new Set();
    this.category = '';
    this.selected = '';
    this.error = '';
  }

  override connectedCallback() {
    super.connectedCallback();
    void this.#change(async () => {});
  }

  /** The page's client, and the tenant every row belongs to. */
  get #place() {
    if (!this.host) {
      throw new Error('The app has no host.');
    }

    return { db: this.host.supabase, tenant: this.host.tenant.id, user: this.host.user.id };
  }

  override willUpdate() {
    const now = this.#trail[this.#at];

    // A new place, not a step back or forward: what was ahead is gone.
    if (now?.view !== this.view || now.category !== this.category || now.selected !== this.selected) {
      const place = { view: this.view, category: this.category, selected: this.selected };

      this.#trail = [...this.#trail.slice(0, this.#at + 1), place];
      this.#at = this.#trail.length - 1;
    }
  }

  // One element for the app's life: its table and an open editor stay when the view changes.
  readonly #content = Object.assign(document.createElement('div'), { className: 'content' });

  // The tree's width, as the user left it on this device.
  #treeWidth = localStorage.getItem(TREE_WIDTH_KEY) ?? '15em';

  readonly #treeResized = (event: Event) => {
    const panel = event.target;

    // Not a field's `change` in a pane.
    if (panel instanceof HTMLElement && panel === event.currentTarget) {
      this.#treeWidth = panel.getAttribute('position') ?? this.#treeWidth;
      localStorage.setItem(TREE_WIDTH_KEY, this.#treeWidth);
    }
  };

  override render() {
    if (this.error) {
      return html`<ui-status-view kind="error" message=${this.error}></ui-status-view>`;
    }

    const view = views.find(({ id }) => id === this.view) ?? views[0]!;
    const shown = this.#shown();
    const note = shown.find(({ id }) => id === this.selected);
    const inNotes = view.id === 'notes';

    // The view's content: the same element in every view, in the split panel's second pane or alone.
    this.#content.slot = inNotes ? 'end' : '';

    renderInto(
      html`
        ${
        note
          ? keyed(note.id, note.deleted_at === null ? this.#editor(note) : this.#deleted(note))
          : html`
            <ui-page-header
              heading=${inNotes ? this.#nameOf(this.category) : view.label}
              subheading=${inNotes && this.category === '' ? 'The notes without a category.' : view.lead}
            >
              ${this.#headerActions(view.id, shown)}
            </ui-page-header>
          `
      }
        <ui-data-table
          ?hidden=${note !== undefined}
          .controller=${this.#tables[view.id]}
          searchable
          density="compact"
          row-action-look="icon"
          footer="none"
        ></ui-data-table>
      `,
      this.#content,
      { host: this },
    );

    return html`
      <ui-app-frame
        nav="rail"
        heading="Notes"
        home-href="#category:"
        active=${view.id}
        .modules=${views.map(({ id, label, icon }) => ({ id, label, icon, href: `#view:${id}` }))}
        .crumbs=${this.#crumbs(note)}
        .back=${this.#at > 0 ? {} : null}
        .forward=${this.#at < this.#trail.length - 1 ? {} : null}
        @navigate=${this.#navigate}
        @back=${(event: Event) => this.#step(event, -1)}
        @forward=${(event: Event) => this.#step(event, 1)}
        ?closable=${this.host?.close !== undefined}
        @close=${() => this.host?.close?.()}
      >
        <span slot="icon" class="icon" style=${`mask-image: ${icons.app}`}></span>

        <div class="page" data-view=${view.id}>
          ${
      inNotes
        ? html`
            <ui-split-panel
              position=${this.#treeWidth}
              min="10em"
              max="60%"
              single-below="52em"
              label="Resize the categories"
              @change=${this.#treeResized}
            >
              <div class="tree" slot="start">
                <div class="tree-header">
                  <span class="caption">Categories</span>
                  <ui-button type="button" variant="subtle" size="small" @click=${this.#addCategory}>
<span class="icon" style=${`mask-image: ${icons.add}`}></span>
New category
</ui-button>
                </div>
                <ui-tree-view
                  label="Categories"
                  .nodes=${this.#nodes([], true, true)}
                  selected=${this.category || TOP}
                  @click=${this.#treeClicked}
                  @select=${(event: CustomEvent<{ id: string }>) =>
          this.#open(event.detail.id === TOP ? '' : event.detail.id)}
                ></ui-tree-view>
              </div>
              ${this.#content}
            </ui-split-panel>
          `
        : this.#content
    }
        </div>
      </ui-app-frame>
    `;
  }

  override updated(changed: Map<string, unknown>) {
    // The tables read the app's state: what they show changed with it.
    if (['notes', 'favorites', 'category', 'view'].some((key) => changed.has(key))) {
      this.#tables[this.view].reload();
    }

    // The tree is new whenever the user comes back to "Notes": its top is open.
    const tree = this.renderRoot.querySelector('ui-tree-view');

    if (tree && !tree.expanded.includes(TOP)) {
      tree.expanded = [...tree.expanded, TOP];
    }
  }

  #headerActions(view: View, shown: readonly Note[]) {
    const button = (label: string, icon: string, run: () => unknown, variant = 'secondary', name = '') =>
      html`
        <ui-button
          slot="actions"
          class=${name}
          type="button"
          variant=${variant}
          aria-label=${label}
          @click=${run}
        >
          <span class="icon" style=${`mask-image: ${icon}`}></span>
          <span class="label">${label}</span>
        </ui-button>
      `;

    if (view === 'trash') {
      return shown.length === 0 ? nothing : html`
        <ui-button slot="actions" type="button" danger @click=${() => this.#deleteForGood(shown)}>
          Empty trash
        </ui-button>
      `;
    }

    if (view !== 'notes') {
      return nothing;
    }

    const category = this.categories.find(({ id }) => id === this.category);

    const menu: MenuEntry[] = category
      ? [
        { label: 'Rename', icon: icons.rename, onSelect: () => void this.#renameCategory(category) },
        { label: 'Move', icon: icons.move, onSelect: () => void this.#moveCategory(category) },
        { label: 'Delete', icon: icons.trash, danger: true, onSelect: () => void this.#deleteCategory(category) },
      ]
      : [];

    return html`
      ${button('Categories', icons.categories, this.#showCategories, 'secondary', 'narrow-only')}
      ${
      category
        ? html`
            <ui-menu-button
              slot="actions"
              variant="subtle"
              chevronless
              placement="bottom-end"
              aria-label="Category"
              .items=${menu}
            >
              <span class="icon" style=${`mask-image: ${icons.more}`}></span>
            </ui-menu-button>
          `
        : nothing
    }
    `;
  }

  #editor(note: Note) {
    const favorite = this.favorites.has(note.id);

    return html`
      <form class="editor" @submit=${(event: SubmitEvent) => this.#save(event, note)}>
        <div class="facts">
          Written by ${note.author?.name || 'somebody'}, changed ${this.#dateOf(note.updated_at)}, in
          "${this.#nameOf(note.category ?? '')}"
        </div>
        <ui-form-layout>
          <ui-text-field name="title" label="Title" .value=${note.title}></ui-text-field>
          <ui-rich-text-editor name="text" label="Text" rows="4" .value=${note.text}></ui-rich-text-editor>
          <ui-form-actions>
            <ui-button variant="primary">Save</ui-button>
            <ui-button
              type="button"
              @click=${() => {
      this.selected = '';
    }}
            >
              Cancel
            </ui-button>
            <span class="note-actions">
            <ui-button type="button" variant="subtle" @click=${() => this.#setFavorite(note, !favorite)}>
              <span class="icon" style=${`mask-image: ${favorite ? icons.unfavorite : icons.favorites}`}></span>
${favorite ? 'Remove favorite' : 'Favorite'}
            </ui-button>
            <ui-button type="button" variant="subtle" @click=${() => this.#moveNotes([note])}>
<span class="icon" style=${`mask-image: ${icons.move}`}></span>
Move</ui-button>
            <ui-button type="button" variant="subtle" danger @click=${() => this.#delete([note])}>
<span class="icon" style=${`mask-image: ${icons.trash}`}></span>
Delete</ui-button>
            </span>
          </ui-form-actions>
        </ui-form-layout>
      </form>
    `;
  }

  /** A note in the trash: to read, to restore or to delete for good. */
  #deleted(note: Note) {
    return html`
      <div class="deleted">
        <div class="facts">
          Written by ${note.author?.name || 'somebody'}, deleted ${this.#dateOf(note.deleted_at ?? '')}
        </div>
        <h3>${note.title || 'Untitled'}</h3>
        <ui-rich-text-editor label="Text" readonly .value=${note.text}></ui-rich-text-editor>
        <div class="buttons">
          <ui-button type="button" variant="primary" @click=${() => this.#restore([note])}>Restore</ui-button>
          <ui-button type="button" danger @click=${() => this.#deleteForGood([note])}>Delete for good</ui-button>
        </div>
      </div>
    `;
  }

  /** A view's notes as a table: a click on a title, or a double click on its row, opens the note. */
  #tableOf(view: View): TableController<Note> {
    const inTrash = view === 'trash';

    const title: TableColumn<Note> = {
      key: 'title',
      card: 'title',
      header: 'Title',
      width: 3,
      sortable: true,
      render: (note) => {
        const link = document.createElement('ui-button');

        link.variant = 'link';
        link.type = 'button';
        link.textContent = `${this.favorites.has(note.id) && view !== 'favorites' ? '★ ' : ''}${
          note.title || 'Untitled'
        }`;
        link.addEventListener('click', () => this.#show(note));

        return link;
      },
    };

    const text: TableColumn<Note> = {
      key: 'text',
      header: 'Text',
      width: 5,
      hideable: true,
      card: 'text',
      render: (note) => note.plain.split('\n').find((line) => line.trim() !== '') ?? '',
    };

    const author: TableColumn<Note> = {
      key: 'author',
      header: 'Written by',
      width: 2,
      sortable: true,
      hideable: true,
      card: 'detail',
      render: (note) => note.author?.name ?? '',
    };

    const category: TableColumn<Note> = {
      key: 'category',
      header: inTrash ? 'Was in' : 'In',
      width: 2,
      sortable: true,
      card: 'detail',
      render: (note) => this.#nameOf(note.category ?? ''),
    };

    const date: TableColumn<Note> = {
      key: inTrash ? 'deleted_at' : 'updated_at',
      header: inTrash ? 'Deleted' : 'Changed',
      width: '13em',
      sortable: true,
      card: 'detail',
      render: (note) => this.#dateOf((inTrash ? note.deleted_at : note.updated_at) ?? ''),
    };

    return createDataTableController<Note>({
      source: (query) =>
        Promise.resolve(
          localPage(this.#shown(view), query, {
            search: ['title', 'plain'],
            sortValue: {
              title: (note) => note.title.toLowerCase(),
              author: (note) => (note.author?.name ?? '').toLowerCase(),
              category: (note) => this.#nameOf(note.category ?? '').toLowerCase(),
            },
          }),
        ),
      rowKey: 'id',
      columns: view === 'notes' ? [title, text, author, date] : [title, text, category, date],
      defaultSort: { key: inTrash ? 'deleted_at' : 'updated_at', direction: 'desc' },
      actions: this.#actionsOf(view),
      empty: views.find(({ id }) => id === view)?.empty ?? '',
    });
  }

  // A row's action that the chosen notes have too (move, delete, restore) is not in the context menu: that menu has
  // the one of the chosen notes, which is the clicked note alone or all of them.
  #actionsOf(view: View): TableActions<Note> {
    const open = singleRowAction<Note>('open', (note) => this.#show(note), {
      label: 'Open',
      icon: icons.open,
      default: true,
    });

    if (view === 'trash') {
      return [
        open,
        singleRowAction<Note>('restore', (note) => this.#restore([note]), {
          label: 'Restore',
          icon: icons.restore,
          contextMenu: false,
        }),
        singleRowAction<Note>('purge', (note) => this.#deleteForGood([note]), {
          label: 'Delete for good',
          icon: icons.trash,
          danger: true,
          contextMenu: false,
        }),
        multiRowAction<Note>('restore-chosen', (notes) => this.#restore(notes), {
          label: 'Restore',
          icon: icons.restore,
        }),
        multiRowAction<Note>('purge-chosen', (notes) => this.#deleteForGood(notes), {
          label: 'Delete for good',
          icon: icons.trash,
          danger: true,
        }),
      ];
    }

    // A new note is one of the chosen category: only where the table shows a category's notes.
    const add = generalAction('new-note', () => void this.#addNote(), {
      label: 'New note',
      icon: icons.add,
      variant: 'primary',
    });

    return [
      ...(view === 'notes' ? [add] : []),
      open,
      singleRowAction<Note>('favorite', (note) => this.#setFavorite(note, true), {
        label: 'Favorite',
        icon: icons.favorites,
        visible: (note) => !this.favorites.has(note.id),
      }),
      singleRowAction<Note>('unfavorite', (note) => this.#setFavorite(note, false), {
        label: 'Remove favorite',
        icon: icons.unfavorite,
        visible: (note) => this.favorites.has(note.id),
      }),
      singleRowAction<Note>('move', (note) => this.#moveNotes([note]), {
        label: 'Move',
        icon: icons.move,
        contextMenu: false,
      }),
      singleRowAction<Note>('delete', (note) => this.#delete([note]), {
        label: 'Delete',
        icon: icons.trash,
        danger: true,
        contextMenu: false,
      }),
      multiRowAction<Note>('move-chosen', (notes) => this.#moveNotes(notes), {
        label: 'Move',
        icon: icons.move,
      }),
      multiRowAction<Note>('delete-chosen', (notes) => this.#delete(notes), {
        label: 'Delete',
        icon: icons.trash,
        danger: true,
      }),
    ];
  }

  #show(note: Note) {
    this.selected = note.id;
  }

  // What is shown

  /** The notes of a view, the one changed last first. */
  #shown(view = this.view): readonly Note[] {
    const kept = this.notes.filter(({ deleted_at }) => deleted_at === null);

    switch (view) {
      case 'notes':
        return kept.filter(({ category }) => (category ?? '') === this.category);
      case 'recent':
        return kept.slice(0, RECENT_COUNT);
      case 'favorites':
        return kept.filter(({ id }) => this.favorites.has(id));
      case 'trash':
        return this.notes.filter(({ deleted_at }) => deleted_at !== null);
    }
  }

  /**
   * The tree: the top, and the categories below it; without `without` and what is in them (a move's targets).
   * With `menus` each node has its context menu; with `counts` the number of its own notes, where it has any.
   */
  #nodes(without: readonly string[] = [], menus = false, counts = false): TreeViewNode[] {
    const menuOf = (category: Category | undefined) => (menus ? { menu: this.#treeMenu(category) } : {});
    const numbers = new Map<string, number>();

    for (const note of counts ? this.notes : []) {
      if (note.deleted_at === null) {
        numbers.set(note.category ?? '', (numbers.get(note.category ?? '') ?? 0) + 1);
      }
    }

    const badgeOf = (place: string) => {
      const count = numbers.get(place) ?? 0;

      return count === 0 ? {} : { badge: { text: String(count), label: count === 1 ? '1 note' : `${count} notes` } };
    };

    const below = (parent: string | null): TreeViewNode[] =>
      this.categories
        .filter((category) => category.parent === parent && !without.includes(category.id))
        .map((category) => ({
          id: category.id,
          label: category.name,
          icon: icons.category,
          children: below(category.id),
          ...badgeOf(category.id),
          ...menuOf(category),
        }));

    return [{ id: TOP, label: TOP_NAME, icon: icons.all, children: below(null), ...badgeOf(''), ...menuOf(undefined) }];
  }

  /** A tree node's context menu; `undefined`: the top's. What is new is made in that category, which is shown. */
  #treeMenu(category: Category | undefined): MenuEntry[] {
    const here = (action: () => unknown) => () => {
      this.category = category?.id ?? '';
      this.selected = '';
      void action();
    };

    const add = [
      { label: 'New note', icon: icons.add, onSelect: here(this.#addNote) },
      { label: 'New category', icon: icons.category, onSelect: here(this.#addCategory) },
    ];

    if (category === undefined) {
      return add;
    }

    return [
      { items: add },
      {
        items: [
          { label: 'Rename', icon: icons.rename, onSelect: () => void this.#renameCategory(category) },
          { label: 'Move', icon: icons.move, onSelect: () => void this.#moveCategory(category) },
          { label: 'Delete', icon: icons.trash, danger: true, onSelect: () => void this.#deleteCategory(category) },
        ],
      },
    ];
  }

  #nameOf(category: string): string {
    return this.categories.find(({ id }) => id === category)?.name ?? TOP_NAME;
  }

  /** The categories from the top down to a category. */
  #pathOf(id: string): Category[] {
    const category = this.categories.find((candidate) => candidate.id === id);

    return category ? [...(category.parent ? this.#pathOf(category.parent) : []), category] : [];
  }

  /** The way to what is shown: the view or the category's path, then the open note. */
  #crumbs(note: Note | undefined): AppFrameCrumb[] {
    const place: AppFrameCrumb[] = this.view === 'notes'
      ? this.#pathOf(this.category).map(({ id, name }) => ({ label: name, href: `#category:${id}` }))
      : [{ label: views.find(({ id }) => id === this.view)?.label ?? '', href: `#view:${this.view}` }];

    return note ? [...place, { label: note.title || 'Untitled' }] : place;
  }

  #dateOf(time: string): string {
    return time === '' ? '' : new Date(time).toLocaleString(this.host?.locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      ...(this.host?.timeZone ? { timeZone: this.host.timeZone } : {}),
    });
  }

  // Moving around

  /** The frame's modules, its crumbs and "Home": the app's own places, no URLs. */
  #navigate(event: CustomEvent<AppFrameNavigateDetail>) {
    const { href } = event.detail;

    event.preventDefault();
    event.stopPropagation();

    if (href.startsWith('#category:')) {
      this.view = 'notes';
      this.category = href.slice('#category:'.length);
      this.selected = '';
    } else if (href.startsWith('#view:')) {
      this.view = views.find(({ id }) => id === href.slice('#view:'.length))?.id ?? 'notes';
      this.selected = '';
    }
  }

  /** Back or forward in the app's own places; the browser's history knows none of them. */
  #step(event: Event, by: number) {
    const place = this.#trail[this.#at + by];

    event.preventDefault();

    if (place) {
      this.#at += by;
      this.view = place.view;
      this.category = place.category;
      this.selected = place.selected;
      this.requestUpdate();
    }
  }

  /** A click on the shown category's node, which the tree does not tell (it is selected): from a note to the cards. */
  #treeClicked(event: MouseEvent) {
    const item = event
      .composedPath()
      .find((target) => target instanceof HTMLElement && target.getAttribute('role') === 'treeitem');

    if (item instanceof HTMLElement && item.dataset['id'] === (this.category || TOP)) {
      this.selected = '';
    }
  }

  /** A category's cards, also from a note of it. */
  #open(category: string) {
    this.category = category;
    this.selected = '';
  }

  /** Opens the tree down to a category. */
  #expandTo(category: string) {
    const tree = this.renderRoot.querySelector('ui-tree-view');

    if (tree) {
      tree.expanded = [...new Set([...tree.expanded, TOP, ...this.#pathOf(category).map(({ id }) => id)])];
    }
  }

  // Loading and changing

  async #load() {
    const { db, tenant } = this.#place;

    const [categories, notes, favorites] = await Promise.all([
      db.from('notes_categories').select('id, parent, name').eq('tenant_id', tenant).order('name').then(rowsOf),
      db
        .from('notes_notes')
        .select('id, category, title, text, updated_at, deleted_at, author:profiles (user_id, name)')
        .eq('tenant_id', tenant)
        .order('updated_at', { ascending: false })
        .then(rowsOf),
      db.from('notes_favorites').select('note').eq('tenant_id', tenant).then(rowsOf),
    ]);

    this.categories = categories as readonly Category[];
    this.notes = (notes as unknown as readonly Omit<Note, 'plain'>[]).map((note) => ({
      ...note,
      plain: plainOf(note.text),
    }));
    this.favorites = new Set((favorites as readonly { note: string }[]).map(({ note }) => note));

    // The shown category was deleted, by somebody else too.
    if (this.category !== '' && !this.categories.some(({ id }) => id === this.category)) {
      this.category = '';
    }
  }

  /** A change, then everything loaded again; whether it worked. A failed one says so in a toast. */
  async #change(work: () => Promise<void>): Promise<boolean> {
    try {
      await work();
      await this.#load();

      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      // Nothing to show yet: the first load failed.
      if (this.notes.length === 0 && this.categories.length === 0) {
        this.error = message;
      } else {
        this.#toasts.error(message);
      }

      return false;
    }
  }

  // The notes

  readonly #addNote = async () => {
    let id = '';

    await this.#change(async () => {
      const { db, tenant } = this.#place;

      const row = rowsOf(
        await db
          .from('notes_notes')
          .insert({ tenant_id: tenant, title: 'New note', category: this.category || null })
          .select('id')
          .single(),
      ) as { id: string };

      id = row.id;
    });

    this.selected = id || this.selected;

    if (id) {
      this.#tell('note-created', 'created a note', []);
    }
  };

  /** Publishes what the user did with notes, addressed to their authors; a failure only shows in the console. */
  #tell(type: string, text: string, notes: readonly Note[]) {
    const to = notes.flatMap(({ author }) => (author ? [author.user_id] : []));

    void this.host?.events
      .publish(type, { text, data: { notes: notes.map(({ id }) => id) }, to })
      .catch((error: unknown) => console.error('The event could not be published.', error));
  }

  async #save(event: SubmitEvent, note: Note) {
    event.preventDefault();

    const data = new FormData(event.target as HTMLFormElement);

    const done = await this.#change(async () => {
      rowsOf(
        await this.#place.db
          .from('notes_notes')
          .update({
            title: String(data.get('title')),
            text: String(data.get('text')),
            updated_at: new Date().toISOString(),
          })
          .eq('id', note.id)
          .select('id'),
      );
    });

    if (done) {
      this.#toasts.success('Saved');
      // The author hears of a change by somebody else.
      this.#tell('note-changed', `changed the note "${String(data.get('title'))}"`, [note]);
    }
  }

  async #setFavorite(note: Note, favorite: boolean) {
    await this.#change(async () => {
      const { db, tenant, user } = this.#place;
      const table = db.from('notes_favorites');

      rowsOf(
        favorite
          ? await table.insert({ tenant_id: tenant, note: note.id }).select('id')
          : await table.delete().eq('note', note.id).eq('user_id', user).select('id'),
      );
    });
  }

  async #moveNotes(notes: readonly Note[]) {
    const target = await this.#chooseCategory(`Move ${this.#titleOf(notes)}`, notes[0]?.category ?? '');

    if (target === undefined) {
      return;
    }

    await this.#change(async () => {
      const ids = notes.map(({ id }) => id);

      rowsOf(await this.#place.db.from('notes_notes').update({ category: target || null }).in('id', ids).select('id'));
    });
  }

  /** One note by its title, several by their number. */
  #titleOf(notes: readonly Note[]): string {
    return notes.length === 1 ? `"${notes[0]?.title || 'Untitled'}"` : `${notes.length} notes`;
  }

  /** Into the trash, at once, with a way back. */
  async #delete(notes: readonly Note[]) {
    const done = await this.#change(() => this.#setDeleted(notes, new Date().toISOString()));

    if (done) {
      this.#toasts.info({
        message: `Moved ${this.#titleOf(notes)} to the trash.`,
        actions: [{ label: 'Undo', onClick: () => void this.#restore(notes) }],
      });
      this.#tell('note-deleted', `moved ${this.#titleOf(notes)} to the trash`, notes);
    }
  }

  async #restore(notes: readonly Note[]) {
    await this.#change(() => this.#setDeleted(notes, null));
  }

  async #setDeleted(notes: readonly Note[], time: string | null) {
    const ids = notes.map(({ id }) => id);

    rowsOf(await this.#place.db.from('notes_notes').update({ deleted_at: time }).in('id', ids).select('id'));
  }

  async #deleteForGood(notes: readonly Note[]) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Delete ${this.#titleOf(notes)} for good?`,
      buttons: { confirm: 'Delete' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#change(async () => {
      rowsOf(
        await this.#place.db.from('notes_notes').delete().in('id', notes.map(({ id }) => id)).select('id'),
      );
    });
  }

  // The categories

  readonly #addCategory = async () => {
    const answer = await this.#dialogs.prompt({
      title: this.category === '' ? 'New category' : `New category in "${this.#nameOf(this.category)}"`,
      label: 'Name',
      required: true,
      buttons: { confirm: 'Create' },
    });

    if (answer.canceled) {
      return;
    }

    const done = await this.#change(async () => {
      const { db, tenant } = this.#place;

      rowsOf(
        await db
          .from('notes_categories')
          .insert({ tenant_id: tenant, parent: this.category || null, name: answer.value.trim() })
          .select('id'),
      );
    });

    if (done) {
      this.#expandTo(this.category);
    }
  };

  async #renameCategory(category: Category) {
    const answer = await this.#dialogs.prompt({
      title: `Rename "${category.name}"`,
      label: 'Name',
      value: category.name,
      required: true,
      buttons: { confirm: 'Rename' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#change(async () => {
      rowsOf(
        await this.#place.db
          .from('notes_categories')
          .update({ name: answer.value.trim() })
          .eq('id', category.id)
          .select('id'),
      );
    });
  }

  async #moveCategory(category: Category) {
    const target = await this.#chooseCategory(`Move "${category.name}"`, category.parent ?? '', [category.id]);

    if (target === undefined) {
      return;
    }

    const done = await this.#change(async () => {
      rowsOf(
        await this.#place.db
          .from('notes_categories')
          .update({ parent: target || null })
          .eq('id', category.id)
          .select('id'),
      );
    });

    if (done) {
      this.#expandTo(category.id);
    }
  }

  /** What is in the category (its notes, also those in the trash, and its categories) moves up to its parent. */
  async #deleteCategory(category: Category) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Delete "${category.name}"? Its notes and categories move to "${this.#nameOf(category.parent ?? '')}".`,
      buttons: { confirm: 'Delete' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#change(async () => {
      const { db } = this.#place;
      const up = { parent: category.parent };

      rowsOf(await db.from('notes_categories').update(up).eq('parent', category.id).select('id'));
      rowsOf(
        await db.from('notes_notes').update({ category: category.parent }).eq('category', category.id).select('id'),
      );
      rowsOf(await db.from('notes_categories').delete().eq('id', category.id).select('id'));

      // Where its notes are now.
      if (this.category === category.id) {
        this.category = category.parent ?? '';
      }
    });
  }

  /** The categories in a drawer, where the page is too narrow for their tree: a choice shows the category. */
  readonly #showCategories = () => {
    const tree = Object.assign(document.createElement('ui-tree-view'), {
      label: 'Categories',
      nodes: this.#nodes(),
      selected: this.category || TOP,
    });

    tree.expanded = [TOP, ...this.#pathOf(this.category).map(({ id }) => id)];

    // As in the tree's own header: a new category, in the one shown. The dialog is outside this element's shadow
    // root, so the icon's look is inline.
    const actions = document.createElement('span');

    renderInto(
      html`
        <ui-button
          type="button"
          variant="subtle"
          size="small"
          @click=${() => {
        drawer.abort();
        void this.#addCategory();
      }}
        >
          <span style=${`display: block; width: 1.1em; height: 1.1em; background: currentcolor; mask: ${icons.add} center / contain no-repeat`}></span>
          New category
        </ui-button>
      `,
      actions,
    );

    const drawer = this.#dialogs.info({
      surface: 'drawer',
      title: 'Categories',
      icon: false,
      headerActions: actions,
      content: tree,
      buttons: { ok: 'Close' },
    });

    tree.addEventListener('select', (event) => {
      this.#open(event.detail.id === TOP ? '' : event.detail.id);
      drawer.abort();
    });
  };

  /** A dialog with the tree to choose a category from: its id, `''` for the top, `undefined` when canceled. */
  async #chooseCategory(title: string, current: string, without: readonly string[] = []): Promise<string | undefined> {
    const tree = Object.assign(document.createElement('ui-tree-view'), {
      label: 'Categories',
      nodes: this.#nodes(without),
      selected: current || TOP,
    });

    tree.expanded = [TOP, ...this.categories.map(({ id }) => id)];

    const answer = await this.#dialogs.form({ title, content: tree, buttons: { confirm: 'Move' } });

    return answer.canceled ? undefined : tree.selected === TOP ? '' : tree.selected;
  }
}

/** The rows of an answer of the database; a failed one throws. */
function rowsOf<Row>(answer: { data: Row | null; error: { message: string } | null }): Row {
  if (answer.error || answer.data === null) {
    throw new Error(answer.error?.message ?? 'No answer.');
  }

  return answer.data;
}
