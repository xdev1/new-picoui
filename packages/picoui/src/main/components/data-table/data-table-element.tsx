/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type {
  AnyTableController,
  FooterMode,
  PagerPosition,
  RowActionLook,
  SavedFilters,
  SelectionAppearance,
  TableDensity,
  TableFilterPlacement,
  TableLayout,
} from '../../api/elements/data-table/data-table.js';
import { passContentOn } from '../shared/app-content.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import { ElementBase } from '../shared/element-base.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { h, render } from '../shared/vdom/vdom.js';
import type { ControllerLink } from './controller.js';
import { linkOf } from './controller.js';
import type { SlotEntry, SlotMap } from './slot-channel.js';
import { slotsOf, slottedOf, watchSlots } from './slot-channel.js';
import type { ContextTarget, TableSettings } from './state/table-model.js';
import { DEFAULT_PAGE_SIZE, TableModel } from './state/table-model.js';
import { adoptTableStyleSheet } from './stylesheet.js';
import { DataTableView } from './view/data-table-view.js';
import { closestOf, listen } from './view/event-path.js';
import { FilterDialog } from './view/filter-dialog.js';
import { filterKeyOwner, firstControlOf, focusFilter } from './view/filter-drawer.js';
import type { PlaceLabel } from './view/parts.js';
import { RowDrag } from './view/row-drag.js';
import { isTextEditingTarget, listenToRows } from './view/row-events.js';
import { listenForTips } from './view/tooltip.js';

export { DataTableElement };

const densities = ['compact', 'normal', 'comfortable'] as const satisfies readonly TableDensity[];
const layouts = ['auto', 'table', 'cards'] as const satisfies readonly TableLayout[];
const footerModes = ['always', 'auto', 'never'] as const satisfies readonly FooterMode[];
const pagerPositions = ['footer', 'toolbar'] as const satisfies readonly PagerPosition[];
const filterPlacements = ['auto', 'table', 'drawer', 'dialog'] as const satisfies readonly TableFilterPlacement[];
const rowActionLooks = ['icon', 'label', 'iconAndLabel'] as const satisfies readonly RowActionLook[];
const selectionAppearances = ['neutral', 'accent'] as const satisfies readonly SelectionAppearance[];

const observedAttributes = [
  'density',
  'layout',
  'footer',
  'pager-position',
  'filter-placement',
  'striped',
  'searchable',
  'reloadable',
  'show-total',
  'selectable-groups',
  'row-action-look',
  'selection-appearance',
  'page-size',
] as const;

// No slots of a host's own content.
const noSlots: SlotMap = new Map();

// Below this width of the table (px) its rows are cards, with the layout `auto`.
const CARDS_BELOW = 576;

/**
 * A data table: the rows of a source, page by page, with sorting, a search, filters, a selection and actions, row
 * details, groups, moving rows and editing a row. What it shows comes from its `controller`
 * (`createDataTableController()`); how, from its attributes. It renders into its shadow root; what the app puts into
 * cells (a node of its own) stays in the element's light DOM, slotted to its place, so the app's CSS reaches it. Its
 * theme and adapter come from the nearest `AppRootElement`.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-data-table searchable reloadable striped></app-data-table>
 * ```
 */
class DataTableElement extends ElementBase {
  static readonly observedAttributes = observedAttributes;

  readonly #link: UiConfigLink;

  readonly #drag: RowDrag;

  #controllerLink: ControllerLink<unknown> | undefined;

  #model: TableModel<unknown> | undefined;

  #pageSizeOptions: readonly number[] | undefined;

  #savedFilters: SavedFilters | undefined;

  readonly #root: ShadowRoot;

  // The app's nodes of this render, by the id of their place (a slot, `content-<id>`), and the ids of all nodes ever
  // placed.
  #placed = new Map<string, PlacedNode>();

  // The elements in the light DOM that carry the placed nodes into their slots, by the id of their place.
  readonly #carriers = new Map<string, HTMLElement>();

  readonly #placeIds = new WeakMap<Node, string>();

  // The slots of a host's own content (see `slot-channel.ts`): those of the last render, and who is told a change.
  #slots: SlotMap = noSlots;

  #slotListener: (() => void) | undefined;

  #lastPlaceId = 0;

  #renderPending = false;

  // The number of the last render: one that waits for the host (see `#renderNow`) gives way to a later one.
  #renderTurn = 0;

  // The drawer was open at the last render: it takes the focus when it opens, and gives it back when it closes.
  #drawerWasOpen = false;

  #editWasOpen: number | undefined;

  // The form of the edited or a new row, while it is open: it stays in view only while it fits the window (`#stickForm`).
  #form: HTMLElement | null = null;

  readonly #formObserver = new ResizeObserver(() => this.#stickForm());

  // The filters as a dialog or a drawer of this package's dialogs (`filterPlacement`: `drawer` or `dialog`).
  readonly #filterDialog = new FilterDialog(
    () => this.#link.theme,
    () => this.#root.querySelector('.data-table > .data-table__dialogs'),
  );

  #cleanups: (() => void)[] = [];

  constructor() {
    super();

    this.#root = this.attachShadow({ mode: 'open' });
    passContentOn(this.#root);

    this.#link = new UiConfigLink({
      config: () => this.#configChanged(),
      texts: () => this.#textsChanged(),
    });

    this.#drag = new RowDrag({
      grid: () => this.#grid(),
      lineCount: () => this.#model?.view().lines.length ?? 0,
      enabled: () => this.#model?.view().canReorder === true,
      move: (from, slot) => this.#model?.moveLine(from, slot),
    });
  }

  /**
   * The table's parts and remote control (`createDataTableController()`); `null` for none (an empty element). One
   * controller serves one element at a time: a controller another element has throws an `Error`, anything that is no
   * controller a `TypeError`.
   */
  get controller(): AnyTableController | null {
    return this.#controller;
  }

  set controller(controller: AnyTableController | null) {
    const link = controller === null ? undefined : linkOf(controller);

    if (link !== undefined && link.element !== undefined && link.element !== this) {
      throw new Error('This data table controller is already used by another data table: use one per table.');
    }

    this.#stop();

    if (this.#controllerLink !== undefined) {
      this.#controllerLink.element = undefined;
    }

    this.#controller = controller;
    this.#controllerLink = link;

    if (link !== undefined) {
      link.element = this;
    }

    // No controller, no table.
    if (controller === null) {
      this.#root.replaceChildren();
      this.#placed = new Map();
      this.#dropCarriers();
      this.#setSlots(noSlots);
    }

    if (this.isConnected) {
      this.#start();
    }
  }

  #controller: AnyTableController | null = null;

  /** The rows' vertical padding: `normal` (the default), `compact` or `comfortable`. */
  get density(): TableDensity {
    return enumAttribute(this.getAttribute('density'), densities, 'normal');
  }

  set density(value: TableDensity) {
    this.setAttribute('density', checkedValue(value, densities, 'density'));
  }

  /**
   * Where the filters open: `drawer` (a drawer of this package's dialogs, at the window's end edge), `dialog` (a form
   * dialog in the middle of the window) or `table` (a drawer over the table itself, at its end edge and as high as
   * it). `auto`, the default: `drawer`, and `table` for a table that is itself in a modal dialog or drawer.
   */
  get filterPlacement(): TableFilterPlacement {
    return enumAttribute(this.getAttribute('filter-placement'), filterPlacements, 'auto');
  }

  set filterPlacement(value: TableFilterPlacement) {
    this.setAttribute('filter-placement', checkedValue(value, filterPlacements, 'filterPlacement'));
  }

  // Where the filters open, with `auto` decided: a table in a modal dialog (also a drawer of the dialogs) keeps its
  // filters in itself, so no second layer covers the first. The dialog is looked for through slots and shadow roots:
  // the content of a dialog element is in its light DOM, the `<dialog>` in its shadow root.
  #filterPlace(): Exclude<TableFilterPlacement, 'auto'> {
    const place = this.filterPlacement;

    if (place !== 'auto') {
      return place;
    }

    let node: Node | null = this;

    while (node !== null) {
      if (node instanceof HTMLDialogElement && node.matches(':modal')) {
        return 'table';
      }

      node = (node instanceof Element ? node.assignedSlot : null) ?? node.parentNode
        ?? (node instanceof ShadowRoot ? node.host : null);
    }

    return 'drawer';
  }

  /**
   * The rows as a table or as cards: `auto` (the default: cards in a narrow table, and the user may choose in the
   * column menu), or fixed as `table` or `cards` (no choice then).
   */
  get layout(): TableLayout {
    return enumAttribute(this.getAttribute('layout'), layouts, 'auto');
  }

  set layout(value: TableLayout) {
    this.setAttribute('layout', checkedValue(value, layouts, 'layout'));
  }

  /**
   * The footer with the pager: `auto` (the default: only with something to page or to choose), `always` (with rows)
   * or `never`.
   */
  get footer(): FooterMode {
    return enumAttribute(this.getAttribute('footer'), footerModes, 'auto');
  }

  set footer(value: FooterMode) {
    this.setAttribute('footer', checkedValue(value, footerModes, 'footer'));
  }

  /** Where the pager is: in the `footer` (the default), or at the end of the `toolbar` (no footer then). */
  get pagerPosition(): PagerPosition {
    return enumAttribute(this.getAttribute('pager-position'), pagerPositions, 'footer');
  }

  set pagerPosition(value: PagerPosition) {
    this.setAttribute('pager-position', checkedValue(value, pagerPositions, 'pagerPosition'));
  }

  /** Every other row with a background. */
  get striped(): boolean {
    return this.hasAttribute('striped');
  }

  set striped(value: boolean) {
    this.toggleAttribute('striped', Boolean(value));
  }

  /** A search box in the toolbar (the source gets its text as `query.search`). */
  get searchable(): boolean {
    return this.hasAttribute('searchable');
  }

  set searchable(value: boolean) {
    this.toggleAttribute('searchable', Boolean(value));
  }

  /** A Reload button in the toolbar. */
  get reloadable(): boolean {
    return this.hasAttribute('reloadable');
  }

  set reloadable(value: boolean) {
    this.toggleAttribute('reloadable', Boolean(value));
  }

  /** The total number of rows after the title. */
  get showTotal(): boolean {
    return this.hasAttribute('show-total');
  }

  set showTotal(value: boolean) {
    this.toggleAttribute('show-total', Boolean(value));
  }

  /** A checkbox in every group header that selects the group's rows (with multi selection). */
  get selectableGroups(): boolean {
    return this.hasAttribute('selectable-groups');
  }

  set selectableGroups(value: boolean) {
    this.toggleAttribute('selectable-groups', Boolean(value));
  }

  /** What a row's action shows when it has an icon and a label: the `icon` (the default), the `label`, or both. */
  get rowActionLook(): RowActionLook {
    return enumAttribute(this.getAttribute('row-action-look'), rowActionLooks, 'icon');
  }

  set rowActionLook(value: RowActionLook) {
    this.setAttribute('row-action-look', checkedValue(value, rowActionLooks, 'rowActionLook'));
  }

  /** A selected row's background: `neutral` (the default) or tinted in the `accent`. */
  get selectionAppearance(): SelectionAppearance {
    return enumAttribute(this.getAttribute('selection-appearance'), selectionAppearances, 'neutral');
  }

  set selectionAppearance(value: SelectionAppearance) {
    this.setAttribute('selection-appearance', checkedValue(value, selectionAppearances, 'selectionAppearance'));
  }

  /**
   * The rows per page: the attribute is what the table starts with (25 without it), the property what it has now
   * (the user may choose another in the footer). Setting it loads the first page; not a positive integer throws a
   * `RangeError`.
   */
  get pageSize(): number {
    return this.#model?.pageSize ?? this.#initialPageSize();
  }

  set pageSize(value: number) {
    if (!Number.isInteger(value) || value < 1) {
      throw new RangeError(`Invalid pageSize: ${String(value)} (a positive integer)`);
    }

    this.setAttribute('page-size', String(value));
    this.#model?.changePageSize(value);
  }

  /** The page sizes the footer offers; `null` (the default): 10, 25, 50, 100. The current size is always among them. */
  get pageSizeOptions(): readonly number[] | null {
    return this.#pageSizeOptions ?? null;
  }

  set pageSizeOptions(value: readonly number[] | null) {
    this.#pageSizeOptions = value ?? undefined;
    this.#requestRender();
  }

  /**
   * Saved filters in the filter drawer: the list the app stores, and how to save, remove and share one; `null` (the
   * default) for none. A changed list is set again.
   */
  get savedFilters(): SavedFilters | null {
    return this.#savedFilters ?? null;
  }

  set savedFilters(value: SavedFilters | null) {
    this.#savedFilters = value ?? undefined;
    this.#requestRender();
  }

  connectedCallback(): void {
    this.#link.connect(this);
    this.#start();
  }

  disconnectedCallback(): void {
    this.#stop();
    this.#link.disconnect();
  }

  attributeChangedCallback(): void {
    this.#requestRender();
  }

  /** Internal: the slots of a host's own content that the table has now (see `slot-channel.ts`). */
  [slotsOf](): SlotMap {
    return this.#slots;
  }

  /** Internal: who is told when these slots change; `null` for nobody. */
  [watchSlots](listener: (() => void) | null): void {
    this.#slotListener = listener ?? undefined;
  }

  // The table lives while the element is connected and has a controller: its state (the page, the search, the
  // selection) starts anew with each start.
  #start(): void {
    const link = this.#controllerLink;

    if (link === undefined || this.#model !== undefined) {
      return;
    }

    const model = new TableModel<unknown>({
      options: () => link.options,
      settings: () => this.#settings(),
      i18n: () => this.#link.i18n,
      pageSize: this.#initialPageSize(),
      grid: () => this.#grid(),
      validate: () => this.#validateForm(),
      render: () => this.#requestRender(),
      selectionChanged: () => {
        for (const listener of link.selectionListeners) {
          listener(model.selection.selectedRows);
        }
      },
    });

    this.#model = model;
    link.model = model;

    adoptTableStyleSheet(this.#root, this.#link.theme);
    this.#listen();
    model.start();
    this.#renderNow();
  }

  #stop(): void {
    this.#filterDialog.close();

    for (const cleanup of this.#cleanups) {
      cleanup();
    }

    this.#cleanups = [];
    this.#model?.dispose();
    this.#model = undefined;

    if (this.#controllerLink !== undefined) {
      this.#controllerLink.model = undefined;
    }
  }

  #settings(): TableSettings {
    return {
      density: this.density,
      layout: this.hasAttribute('layout') ? this.layout : undefined,
      footer: this.footer,
      pagerPosition: this.pagerPosition,
      filterPlacement: this.#filterPlace(),
      striped: this.striped,
      searchable: this.searchable,
      reloadable: this.reloadable,
      showTotal: this.showTotal,
      selectableGroups: this.selectableGroups,
      rowActionLook: this.rowActionLook,
      selectionAppearance: this.selectionAppearance,
      pageSizeOptions: this.#pageSizeOptions,
      savedFilters: this.#savedFilters,
    };
  }

  // A missing or invalid attribute is the default.
  #initialPageSize(): number {
    const value = Number(this.getAttribute('page-size'));

    return Number.isInteger(value) && value >= 1 ? value : DEFAULT_PAGE_SIZE;
  }

  #grid(): HTMLElement | null {
    return this.#root.querySelector<HTMLElement>('.data-table__grid');
  }

  // The library's editors check themselves (an app's own is its own matter). All of them are asked, so each invalid
  // one shows its message; the first takes the focus.
  #validateForm(): boolean {
    const editors = this.#root.querySelectorAll<HTMLElement & { reportValidity: () => boolean }>(
      '.data-table__form .data-table__editor',
    );

    return [...editors].filter((editor) => !editor.reportValidity()).length === 0;
  }

  // A provider's new theme or adapter.
  #configChanged(): void {
    if (this.#model !== undefined) {
      adoptTableStyleSheet(this.#root, this.#link.theme);
      this.#textsChanged();
    }
  }

  // Another language: the app's content is asked again.
  #textsChanged(): void {
    this.#model?.refreshContent();
    this.#requestRender();
  }

  // The listeners that live as long as the table: on its shadow root, so they see whatever is rendered, with the
  // targets of that tree (at the element itself, every target would be the element).
  #listen(): void {
    const model = () => this.#model;

    // Before the context menu element sees the event: its entries are those of the row or group header clicked.
    const contextMenu = (event: MouseEvent) => this.#prepareContextMenu(event);
    const keyDown = (event: KeyboardEvent) => this.#keyDown(event);
    const pointerDown = (event: PointerEvent) => this.#pointerDownOutside(event);
    const escape = (event: KeyboardEvent) => this.#escapeElsewhere(event);

    // Below the cards' breakpoint, an `auto` table shows cards.
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        this.#model?.setNarrow(entry.contentRect.width > 0 && entry.contentRect.width < CARDS_BELOW);
        // The filter pills may wrap differently now.
        this.#placeDrawer();
      }
    });

    observer.observe(this);
    const root = this.#root;

    document.addEventListener('pointerdown', pointerDown, { capture: true });
    document.addEventListener('keydown', escape);
    const resize = () => this.#stickForm();
    window.addEventListener('resize', resize);

    this.#cleanups = [
      () => window.removeEventListener('resize', resize),
      () => {
        this.#formObserver.disconnect();
        this.#form = null;
      },
      listenToRows(root, model),
      listenForTips(root, () => root.querySelector<HTMLElement>('.data-table > .data-table__tooltip')),
      () => observer.disconnect(),
      listen(root, 'contextmenu', contextMenu, { capture: true }),
      listen(root, 'keydown', keyDown),
      () => document.removeEventListener('pointerdown', pointerDown, { capture: true }),
      () => document.removeEventListener('keydown', escape),
    ];
  }

  // The context menu of a row (or its detail row, or its card) or of a group header: the table's context menu element
  // gets the entries for what was clicked, and opens. Without entries (no actions for it, a control of its own, the
  // form) the browser's own menu shows.
  #prepareContextMenu(event: MouseEvent): void {
    const menu = this.#root.querySelector<HTMLElement & { items: readonly unknown[] }>('.data-table__context-menu');
    const origin = event.target instanceof Element ? event.target : null;
    const element = closestOf(event, '[data-row-key], [data-group-key]');

    if (menu === null || this.#model === undefined) {
      return;
    }

    const target: ContextTarget | undefined = element == null || element.hasAttribute('data-edit-form')
      ? undefined
      : element.dataset['groupKey'] !== undefined
      ? { type: 'group', key: element.dataset['groupKey'] }
      : { type: 'row', key: element.dataset['rowKey'] ?? '' };

    menu.items = target === undefined || isTextEditingTarget(origin) ? [] : this.#model.contextMenuOf(target);
  }

  // The keys of the open edit form and of the open filter drawer: Enter in a text input confirms (saves the row,
  // applies the filters), Escape cancels. Not the keys of a popup inside them (a select's list, a date picker): it
  // chooses or closes there.
  #keyDown(event: KeyboardEvent): void {
    const model = this.#model;
    const origin = event.target instanceof Element ? event.target : null;

    if (model === undefined || origin === null || event.defaultPrevented || event.isComposing) {
      return;
    }

    // The keys of the filters' dialog are the dialog's.
    if (closestOf(event, '.data-table__dialogs') !== null) {
      return;
    }

    const owner = filterKeyOwner(event);
    const inForm = closestOf(event, '[data-edit-form]') !== null;
    const inDrawer = closestOf(event, '[data-filter-drawer]') !== null;

    if (event.key === 'Enter' && owner === 'input' && (inForm || inDrawer)) {
      event.preventDefault();

      if (inForm) {
        model.edit.save();
      } else {
        model.drawer.apply();
      }
    } else if (
      event.key === 'Escape' && owner !== 'popup' && (model.edit.current !== undefined || model.drawer.isOpen)
    ) {
      event.preventDefault();
      event.stopPropagation();

      if (model.edit.current !== undefined) {
        model.edit.cancel();
      } else {
        model.drawer.close();
      }
    }
  }

  // A press outside the open filter drawer closes it, but only while nothing was changed since it opened (else the
  // draft would be lost by accident). Not outside: the drawer, its popups, and the filter button (it toggles).
  #pointerDownOutside(event: PointerEvent): void {
    const drawer = this.#model?.drawer;

    // As a dialog, the filters close by the dialog's own rules.
    if (
      drawer === undefined || !drawer.isOpen || drawer.isChanged || event.button !== 0
      || this.#filterPlace() !== 'table'
    ) {
      return;
    }

    const inside = event.composedPath().some((node) =>
      node instanceof Element
      && (node.hasAttribute('data-filter-drawer') || node.hasAttribute('popover')
        || node.classList.contains('data-table__filter-button-group'))
    );

    if (inside) {
      return;
    }

    // The click that closes it does nothing else (a row is not selected by it).
    const swallow = (click: MouseEvent) => {
      click.stopPropagation();
      click.preventDefault();
    };

    document.addEventListener('click', swallow, { capture: true });
    document.addEventListener(
      'pointerup',
      () => setTimeout(() => document.removeEventListener('click', swallow, { capture: true })),
      { capture: true, once: true },
    );
    drawer.close();
  }

  // Escape closes the open filter drawer also while the focus is elsewhere on the page (after a click on a disabled
  // part). Not the Escape of a popup (it closes the popup), nor one handled already (the table's own stops it).
  #escapeElsewhere(event: KeyboardEvent): void {
    const drawer = this.#model?.drawer;

    if (
      drawer?.isOpen === true && event.key === 'Escape' && !event.defaultPrevented && !event.isComposing
      && filterKeyOwner(event) !== 'popup' && this.#filterPlace() === 'table'
    ) {
      drawer.close();
    }
  }

  // The open filter drawer covers the toolbar's bar and the filter pills too: it reaches up by the distance from the
  // top of the bar (or of the pills, without a bar) to its own place, measured after each render and when the table
  // changes its size. When it has just opened, it is also decided whether its filters get two columns: when one
  // column would scroll (before it reaches up: it grows by that, so the filters may scroll by that much less).
  #placeDrawer(): void {
    const drawer = this.#root.querySelector<HTMLElement>('.data-table > .data-table__stack > .data-table__drawer');
    const state = this.#model?.drawer;

    if (drawer === null || state === undefined) {
      return;
    }

    const toolbar = this.#root.querySelector('.data-table > .data-table__toolbar');
    const top = toolbar?.querySelector('.data-table__bar') ?? toolbar?.querySelector('.data-table__pills');
    const stack = drawer.parentElement;

    const reach = top == null || stack === null
      ? 0
      : Math.max(0, stack.getBoundingClientRect().top - top.getBoundingClientRect().top);

    if (state.twoColumns === undefined) {
      const body = drawer.querySelector('.data-table__drawer-body');

      state.layOut(body !== null && body.scrollHeight - body.clientHeight > reach + 1);
    }

    drawer.style.top = `${-reach}px`;
  }

  // Many changes in one task give one render.
  #requestRender(): void {
    if (this.#model === undefined || this.#renderPending) {
      return;
    }

    this.#renderPending = true;

    queueMicrotask(() => {
      this.#renderPending = false;
      this.#renderNow();
    });
  }

  #renderNow(): void {
    const model = this.#model;

    if (model === undefined) {
      return;
    }

    this.#placed = new Map();

    const slots = new Map<string, SlotEntry>();

    const context = {
      view: model.view(),
      model,
      drag: this.#drag,
      place: (content: Node, label?: PlaceLabel) => this.#place(content, label, slots),
    };

    // The view first (its components are called at once, so every node of the app has its place now), then the
    // content that is no longer placed goes, before the tree changes: while a slot's content is still among the
    // element's children, each slot that goes or comes makes the browser assign all of them again (a page of rows:
    // thousands of slots times thousands of children).
    const view = <DataTableView context={context} />;
    // The filters of the dialog too: their content has its places now.
    const filterDialogView = this.#filterDialog.prepare(context);
    const turn = ++this.#renderTurn;

    const finish = () => {
      // Not when another render came meanwhile, or the table stopped.
      if (turn !== this.#renderTurn || this.#model !== model) {
        return;
      }

      render(view, this.#root);
      this.#setSlots(slots);
      this.#fillPlaces();
      this.#filterDialog.sync(context, filterDialogView);
      this.#placeDrawer();
      this.#watchForm();
      this.#moveFocus(context.view);
    };

    this.#dropCarriers();

    // The carriers are the element's own, gone by now. A host removes its content itself: it is told the slots that
    // stay, and the tree changes after it had its turn (a microtask), then it is told the new ones.
    const kept = new Map([...this.#slots].filter(([name]) => slots.has(name)));

    if (this.#slotListener !== undefined && kept.size < this.#slots.size) {
      this.#setSlots(kept);
      queueMicrotask(finish);
    } else {
      finish();
    }
  }

  // The place of the app's content in the tree: the name of its slot. A node's is the same on every render; a
  // host's slotted content names its own, and is only noted in `slots`. `label`: the name of the place (a filter's,
  // an editor's), which the content refers to.
  #place(node: Node, label: PlaceLabel | undefined, slots: Map<string, SlotEntry>): string {
    const slotted = slottedOf(node);

    if (slotted !== undefined) {
      slots.set(slotted.name, { value: slotted.value, label });

      return slotted.name;
    }

    let id = this.#placeIds.get(node);

    if (id === undefined) {
      id = String(++this.#lastPlaceId);
      this.#placeIds.set(node, id);
    }

    this.#placed.set(id, { node, label });

    return `content-${id}`;
  }

  // The slots of the host's own content after a render; the host is told only a change (its values are kept from
  // render to render, like the app's nodes).
  #setSlots(slots: SlotMap): void {
    const before = this.#slots;

    const same = slots.size === before.size && [...slots].every(([name, entry]) => {
      const known = before.get(name);

      return known !== undefined && known.value === entry.value && known.label?.id === entry.label?.id
        && known.label?.text === entry.label?.text;
    });

    if (!same) {
      this.#slots = slots;
      this.#slotListener?.();
    }
  }

  // Before a render: the carriers of the nodes that are no longer placed go.
  #dropCarriers(): void {
    for (const [id, carrier] of this.#carriers) {
      if (!this.#placed.has(id)) {
        carrier.remove();
        this.#carriers.delete(id);
      }
    }
  }

  // After a render: each placed node is in the light DOM, in a carrier that names its slot (the node itself stays
  // the app's, untouched). A label comes along, hidden, before its node: the node names itself by the label's id
  // (`aria-labelledby`), and ids do not reach into a shadow root.
  #fillPlaces(): void {
    const added: HTMLElement[] = [];

    for (const [id, { node, label }] of this.#placed) {
      let carrier = this.#carriers.get(id);

      if (carrier === undefined) {
        carrier = document.createElement('span');
        carrier.slot = `content-${id}`;
        this.#carriers.set(id, carrier);
      }

      const name = label === undefined ? undefined : labelOf(carrier, label);
      const children = name === undefined ? [node] : [name, node];

      if (
        carrier.childNodes.length !== children.length || children.some((child, at) => carrier.childNodes[at] !== child)
      ) {
        carrier.replaceChildren(...children);
      }

      if (carrier.parentNode !== this) {
        added.push(carrier);
      }
    }

    // In one step: a page of rows brings many.
    this.append(...added);
  }

  #watchForm(): void {
    const form = this.#root.querySelector<HTMLElement>('.data-table__form');

    if (form === this.#form) {
      return;
    }

    this.#formObserver.disconnect();
    this.#form = form;

    if (form !== null) {
      this.#formObserver.observe(form);
      this.#stickForm();
    }
  }

  // The form stays at the top while the page scrolls, as long as the table is there. Not one that is nearly
  // as high as the window or higher: stuck, its lower fields could not be scrolled into view.
  #stickForm(): void {
    const form = this.#form;

    form?.parentElement?.toggleAttribute('data-sticky', form.offsetHeight <= window.innerHeight * 0.8);
  }

  // The filter drawer and the edit form take the focus when they open: the drawer's clicked filter (a pill) or its
  // first one, the form's first editor.
  #moveFocus(
    view: { drawer: { isOpen: boolean; focusKey: string | undefined }; edit: { id: number } | undefined },
  ): void {
    if (view.drawer.isOpen && !this.#drawerWasOpen) {
      focusFilter(this.#root.querySelector('[data-filter-drawer]'), view.drawer.focusKey);
    }

    if (view.edit !== undefined && view.edit.id !== this.#editWasOpen) {
      firstControlOf(this.#root.querySelector('[data-edit-form]'), '.data-table__editor')?.focus();
    }

    this.#drawerWasOpen = view.drawer.isOpen;
    this.#editWasOpen = view.edit?.id;
  }
}

// A node of the app at its place, with the place's label.
type PlacedNode = { node: Node; label: PlaceLabel | undefined };

// The hidden label in a carrier, made once and kept (its text follows the language).
function labelOf(carrier: HTMLElement, label: PlaceLabel): HTMLElement {
  const first = carrier.firstElementChild;
  const name = first instanceof HTMLElement && first.id === label.id ? first : document.createElement('span');

  name.id = label.id;
  name.hidden = true;

  if (name.textContent !== label.text) {
    name.textContent = label.text;
  }

  return name;
}
