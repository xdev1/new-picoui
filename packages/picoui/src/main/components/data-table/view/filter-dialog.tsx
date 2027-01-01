/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { DialogHandle, DialogsController, FormDialogResult, TableFilterPlacement, Theme } from '../../../index.js';
import { createDialogsController } from '../../dialogs/controller/controller.js';
import type { VElement } from '../../shared/vdom/types.js';
import { h, render } from '../../shared/vdom/vdom.js';
import { adoptTableStyleSheet } from '../stylesheet.js';
import type { ViewContext } from './context.js';
import { FilterRows, focusFilter, SavedFiltersFooter } from './filter-drawer.js';
import { flag, Icon, IconButton, type PlaceLabel } from './parts.js';

export type { FilterDialogView };
export { FilterDialog };

// What the dialog shows of the filters: their content, and the names of the table's slots in it.
type FilterDialogView = { content: VElement; slots: ReadonlySet<string> };

// The texts the dialog shows itself.
type DialogTexts = { title: string; apply: string; cancel: string };

// A dialog on screen: its handle, the roots the table renders into, and the texts it was given last.
type OpenDialog = {
  handle: DialogHandle<FormDialogResult>;
  content: HTMLElement;
  root: ShadowRoot;
  actions: HTMLElement;
  actionsRoot: ShadowRoot;
  // Whether the header has the actions: only while one of them shows.
  hasActions: boolean;
  titleRoot: ShadowRoot;
  iconRoot: ShadowRoot;
  texts: DialogTexts;
  theme: Theme;
};

// The table's filters as a form dialog of this package's dialogs, with the settings `filterPlacement: 'dialog'` (in the
// middle of the window) and `'drawer'` (the dialogs' drawer, at the window's end edge): in place of the table's own
// drawer. The dialog has the close button, Cancel and Apply. The table renders the rest into it, each into an element
// with the table's stylesheet in a shadow root of its own: the icon (the filter button's, in the accent while filters
// are set), the title (with the number of filters set after it), the header's actions (Clear and Reset, as in the
// drawer's header) and the content (the filters and the saved filters). The draft is the drawer's
// (`FilterDrawerState`): Apply applies it, closing drops it.
// The dialog is mounted in the table's shadow root (`mountTarget`; a modal dialog is in the top layer wherever it is
// in the tree), so its content is in the table's shadow tree: an app's own filter control keeps its place of the table
// (the name of its slot), and the content passes that slot on. So a control shows here as in the table, whoever
// renders it (the app's node in the table's carrier, React, Vue).
class FilterDialog {
  readonly #theme: () => Theme;

  readonly #mountTarget: () => ParentNode | null;

  #dialogs: DialogsController | undefined;

  #open: OpenDialog | undefined;

  // What was rendered last: the answers of the dialog act on it.
  #context: ViewContext<never> | undefined;

  constructor(theme: () => Theme, mountTarget: () => ParentNode | null) {
    this.#theme = theme;
    this.#mountTarget = mountTarget;
  }

  // While the table builds its view (before `sync`): the filters as the dialog shows them, their content at the
  // table's own places. Nothing while the filters are closed or in the table itself.
  prepare<Row>(context: ViewContext<Row>): FilterDialogView | undefined {
    const { settings, drawer } = context.view;

    if (!drawer.isOpen || settings.filterPlacement === 'table') {
      return undefined;
    }

    const slots = new Set<string>();

    const filters = {
      ...context,
      place: (node: Node, label?: PlaceLabel) => {
        const name = context.place(node, label);

        slots.add(name);

        return name;
      },
    };

    return {
      slots,
      content: (
        <div class="data-table" data-density={settings.density} data-filter-dialog="">
          <FilterRows context={filters} twoColumns={false} />
          {settings.savedFilters !== undefined && (
            <SavedFiltersFooter
              context={filters}
              saved={settings.savedFilters}
            />
          )}
        </div>
      ),
    };
  }

  // After each render of the table: the dialog opens with the filters, follows them, and goes with them.
  sync<Row>(context: ViewContext<Row>, prepared: FilterDialogView | undefined): void {
    const { view } = context;
    const place = view.settings.filterPlacement;

    this.#context = context as unknown as ViewContext<never>;

    if (prepared === undefined || place === 'table') {
      this.close();

      return;
    }

    const open = this.#open ?? this.#show(place);
    const texts = this.#texts();
    const theme = this.#theme();

    if (open.theme !== theme) {
      open.theme = theme;
      adoptTableStyleSheet(open.root, theme);
      adoptTableStyleSheet(open.actionsRoot, theme);
      adoptTableStyleSheet(open.titleRoot, theme);
      adoptTableStyleSheet(open.iconRoot, theme);
    }

    if (Object.entries(texts).some(([key, text]) => open.texts[key as keyof DialogTexts] !== text)) {
      open.texts = texts;

      open.handle.update({
        buttons: { confirm: texts.apply, cancel: texts.cancel },
      });
    }

    this.#render(open, prepared);
  }

  // Takes the dialog away, if there is one: the table closed its filters itself, or goes.
  close(): void {
    const open = this.#open;

    this.#open = undefined;
    open?.handle.abort();
  }

  #texts(): DialogTexts {
    const text = this.#context!.view.text;

    return {
      title: text('tableFilters', null),
      apply: text('tableApplyFilters', null),
      cancel: text('tableCancelFilters', null),
    };
  }

  #show(place: Exclude<TableFilterPlacement, 'auto' | 'table'>): OpenDialog {
    const content = document.createElement('div');
    const root = content.attachShadow({ mode: 'open' });
    const actions = document.createElement('div');
    const actionsRoot = actions.attachShadow({ mode: 'open' });
    const title = document.createElement('span');
    const titleRoot = title.attachShadow({ mode: 'open' });
    const icon = document.createElement('span');
    const iconRoot = icon.attachShadow({ mode: 'open' });
    const texts = this.#texts();
    const theme = this.#theme();

    adoptTableStyleSheet(root, theme);
    adoptTableStyleSheet(actionsRoot, theme);
    adoptTableStyleSheet(titleRoot, theme);
    adoptTableStyleSheet(iconRoot, theme);

    // The dialog's first focus: the clicked filter (a pill), else the first one. Enter in a text input applies by
    // the dialog itself.
    // As high as the room the dialog gives its content (a drawer's whole body). Inline: the element is in the
    // dialog's light DOM, where no stylesheet of the table reaches it.
    content.style.height = '100%';
    content.autofocus = true;
    // A modal dialog focuses its first focusable element itself when it opens, here a text filter's select of the
    // match modes: a field does not take the focus from an element inside it, so that one gives it up first.
    content.focus = () => {
      if (root.activeElement instanceof HTMLElement) {
        root.activeElement.blur();
      }

      focusFilter(root.firstElementChild, this.#context?.view.drawer.focusKey);
    };

    this.#dialogs ??= createDialogsController({ mountTarget: this.#mountTarget });

    const handle = this.#dialogs.form({
      title,
      icon,
      content,
      surface: place,
      width: 'medium',
      nativeValidation: false,
      buttons: { cancel: texts.cancel, confirm: texts.apply },
    });

    const open: OpenDialog = {
      handle,
      content,
      root,
      actions,
      actionsRoot,
      hasActions: false,
      titleRoot,
      iconRoot,
      texts,
      theme,
    };

    this.#open = open;
    void this.#run(open);

    return open;
  }

  // The dialog's answer: Apply (also Enter) or a way to close it.
  async #run(open: OpenDialog): Promise<void> {
    const drawer = () => this.#context!.view.drawer;

    const result = await open.handle;

    // Not when the table took the dialog away itself.
    if (this.#open === open) {
      this.#open = undefined;

      if (result.canceled) {
        drawer().close();
      } else {
        drawer().apply();
      }
    }
  }

  #render(open: OpenDialog, prepared: FilterDialogView): void {
    const context = this.#context!;
    const { settings, text, drawer } = context.view;
    const count = Object.keys(drawer.draft).length;

    render(prepared.content, open.root);
    this.#passSlotsOn(open.content, prepared.slots);

    render(
      <div class="data-table" data-density={settings.density} data-filter-dialog-actions="">
        {count > 0 && <IconButton icon="eraser" tip={text('tableClear', null)} onclick={() => drawer.load({})} />}
        {drawer.isChanged && (
          <IconButton
            icon="rotate"
            tip={text('tableResetFilters', null)}
            onclick={() => drawer.load(context.view.filters)}
          />
        )}
      </div>,
      open.actionsRoot,
    );

    // Without an action the header has no place for them (and no line before its close button).
    const hasActions = count > 0 || drawer.isChanged;

    if (hasActions !== open.hasActions) {
      open.hasActions = hasActions;
      open.handle.update({ headerActions: hasActions ? open.actions : null });
    }

    render(
      <span class="data-table" data-filter-dialog-title="">
        {open.texts.title}
        {count > 0 && <span class="data-table__badge" aria-hidden="true">{count}</span>}
      </span>,
      open.titleRoot,
    );

    render(
      <span class="data-table" data-filter-dialog-icon="" data-active={flag(count > 0)}>
        <Icon name="filterLines" />
      </span>,
      open.iconRoot,
    );
  }

  // The content's own slots get what the table's slots of the same names have: per name a slot of the table's tree
  // among the content's children, assigned to the content's.
  #passSlotsOn(content: HTMLElement, names: ReadonlySet<string>): void {
    const passed = new Map([...content.children].map((child) => [child.slot, child]));

    for (const [name, slot] of passed) {
      if (!names.has(name)) {
        slot.remove();
      }
    }

    for (const name of names) {
      if (!passed.has(name)) {
        const slot = document.createElement('slot');

        slot.name = name;
        slot.slot = name;
        content.append(slot);
      }
    }
  }
}
