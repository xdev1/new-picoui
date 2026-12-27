import { css, html, LitElement, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import type { MenuEntry } from 'picoui';
import 'picoui/button';
import 'picoui/dialog';
import 'picoui/menu-button';
import 'picoui/meter';
import 'picoui/status-view';
import 'picoui/switch';

import { appFilesOf } from './app-files.js';
import type { AppAction, AppEvent, AppRecord, DashboardCard, DashboardContent, ShellHost } from './apps.js';
import { loadAppModule, messageOf } from './apps.js';
import { backend } from './backend.js';
import type { EventNotification } from './events.js';
import { agoText, appEventsOf, onEvent } from './events.js';
import type { DashboardLayout } from './ports.js';
import { linkRouteOf } from './routes.js';
import { currentLocale } from './settings.js';
import { settingsIcons } from './settings-icons.js';
import type { Tenant } from './tenants.js';

export type { ShellAction };

/** An action of an app, with its app. */
type ShellAction = { app: AppRecord; action: AppAction };

/** A card of an app, with what it loaded so far: neither content nor error while it loads. */
type ShownCard = { app: AppRecord; card: DashboardCard; content?: DashboardContent; error?: string };

/** A card's name in a user's layout. */
const keyOf = ({ app, card }: ShownCard): string => `${app.id}/${card.id}`;

/** Nothing chosen: the dashboard's own order, every card shown. */
const noLayout: DashboardLayout = { cards: [], hidden: [] };

/** A card with its place in the grid: `full` takes a whole row. */
type PlacedCard = { shown: ShownCard; full: boolean };

/** A number of the shell's in the row of numbers. */
type NumberTile = {
  title: string;
  icon: string;
  value: string;
  /** The line below the value. */
  line: unknown;
  /** Leads to what the number counts; none: the tile is only to read. */
  open?: () => void;
};

const DAY = 24 * 60 * 60 * 1000;

/** How many events the page loads: all of them are in the drawer, the latest in the page. */
const ACTIVITY_COUNT = 50;
const ACTIVITY_SHOWN = 6;

/** What the page has room for, whatever the number of apps: the actions, the rows of cards. */
const ACTION_COUNT = 3;
const CARD_ROWS = 3;
/** The most lines a card's list shows: the cards of a row stay about as high. */
const LIST_LINES = 4;

/**
 * A tenant's start page, the dashboard, in place of the cockpit's own: a greeting with what the user may start in
 * the apps, a row of the shell's own numbers, the apps' cards, and beside them what happened in the workspace. One screen
 * whatever the number of apps: what does not fit is behind "Show more". Fires `desk-open` (its detail a path) for
 * an app or a page of the shell.
 */
class DeskHomePage extends LitElement {
  static override properties = {
    name: {},
    tenant: { attribute: false },
    apps: { attribute: false },
    order: { attribute: false },
    actions: { attribute: false },
    fixedApps: { attribute: false },
    host: { attribute: false },
    shown: { type: Boolean },
    cards: { state: true },
    events: { state: true },
    expanded: { state: true },
    activityOpen: { state: true },
    notifications: { attribute: false },
    numbers: { state: true },
    notificationsOpen: { state: true },
    layout: { state: true },
    customizing: { state: true },
    ready: { state: true },
    announcement: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100%;
      overflow: auto;
      overscroll-behavior: none;
      /* A gray ground, darker than the cards on it in both color schemes. */
      background: light-dark(
        color-mix(in srgb, var(--surface), black 5%),
        color-mix(in srgb, var(--surface), black 35%)
      );
      --surface: var(--ui-color-background, Canvas);
      --accent: var(--ui-color-accent, currentcolor);
      --line: color-mix(in srgb, currentcolor 14%, transparent);
      --bad: var(--ui-color-danger, light-dark(#c03434, #ff8080));
    }

    .page {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      box-sizing: border-box;
      max-width: 80rem;
      margin-inline: auto;
      padding: 1.75rem 1.75rem 2.5rem;
      font-size: 0.875rem;
      container: home / inline-size;
    }

    /* The page's name, for assistive tech: the greeting is what shows. */
    .title {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: 0;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .icon {
      display: block;
      flex: none;
      width: 1.125rem;
      height: 1.125rem;
      background: currentcolor;
      mask: center / contain no-repeat;
    }

    .muted {
      font-size: 0.8125rem;
      opacity: 0.65;
    }

    .strong {
      font-weight: 600;
    }

    /* The greeting, and what to start. */
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      gap: 0.75rem 1.5rem;
      margin-block-end: 0.375rem;
    }

    .greeting {
      margin: 0;
      font-size: 1.625rem;
      font-weight: 650;
      line-height: 1.2;
      letter-spacing: -0.02em;
    }

    .lead {
      margin: 0.25rem 0 0;
      opacity: 0.65;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-inline-start: auto;
    }

    .actions .icon {
      width: 1rem;
      height: 1rem;
    }

    .action {
      display: flex;
      align-items: center;
      gap: 0.4375rem;
    }

    /* The shell's numbers: the tiles share the row. */
    .stats {
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
      gap: 1rem;
    }

    .stats[data-square] {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-auto-rows: 1fr;
      grid-auto-flow: row;
    }

    .stat {
      position: relative;
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 8.25rem;
      padding: 1rem 1.125rem 0;
      overflow: hidden;
      border: 1px solid transparent;
      border-radius: 0.75rem;
      /* A soft tint of the accent towards the corner with the app's icon. */
      --tint: var(--accent);
      background: linear-gradient(135deg, var(--surface) 55%, color-mix(in srgb, var(--tint) 16%, var(--surface)));
      color: inherit;
      font: inherit;
      text-align: start;
    }

    button.stat {
      cursor: pointer;
    }

    button.stat:hover {
      border-color: color-mix(in srgb, var(--tint) 60%, transparent);
    }

    /* The app's icon, large and faint, in the tile's corner: only decoration. */
    .mark {
      position: absolute;
      inset-block-end: 0.375rem;
      inset-inline-end: 0.375rem;
      width: 3.25rem;
      height: 3.25rem;
      background: var(--tint);
      opacity: 0.14;
      mask: center / contain no-repeat;
      pointer-events: none;
    }

    .stat-top {
      display: flex;
      align-items: center;
      gap: 0.5625rem;
      font-size: 0.8125rem;
      opacity: 0.75;
    }

    .tile {
      display: grid;
      flex: none;
      place-items: center;
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 0.5rem;
      background: color-mix(in srgb, var(--accent) 12%, transparent);
      color: var(--accent);
    }

    .tile .icon {
      width: 1rem;
      height: 1rem;
    }

    .stat-value {
      margin-block-start: 0.625rem;
      overflow: hidden;
      font-size: 1.875rem;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
      letter-spacing: -0.02em;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .stat-line {
      margin-block: 0.125rem 0.75rem;
      overflow: hidden;
      font-size: 0.8125rem;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .stat-line .rest {
      opacity: 0.65;
    }

    .failed {
      color: var(--bad);
    }

    /* The cards, and the activity beside them. */
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 21rem;
      align-items: start;
      gap: 1rem;
    }

    .main {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      min-width: 0;
    }

    .cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }

    .card {
      display: flex;
      flex-direction: column;
      min-width: 0;
      border-radius: 0.75rem;
      background: var(--surface);
    }

    .card[data-full] {
      grid-column: 1 / -1;
    }

    .card header {
      display: flex;
      align-items: center;
      gap: 0.5625rem;
      padding: 0.75rem 0.5rem 0.5rem 1rem;
    }

    .card header .tile {
      width: 1.5rem;
      height: 1.5rem;
      border-radius: 0.4375rem;
    }

    .card header .tile .icon {
      width: 0.875rem;
      height: 0.875rem;
    }

    .card h2 {
      margin: 0;
      font-size: 0.875rem;
      font-weight: 600;
    }

    .card h2 {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* The way to the card's app: its name, so a card says which app it is of. */
    .card header ui-button {
      flex: none;
      margin-inline: auto 0.5rem;
    }

    .card header ui-button .icon {
      display: inline-block;
      width: 0.875rem;
      height: 0.875rem;
      margin-inline-start: 0.125rem;
      vertical-align: -0.1875em;
    }

    .card-body {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 1rem;
      padding: 0.5rem 1rem 1rem;
    }

    .numbers {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem 2rem;
    }

    .number {
      font-size: 1.5rem;
      font-weight: 600;
      line-height: 1.2;
    }

    .rows {
      margin: 0;
      padding: 0 1rem 0.5rem;
      list-style: none;
    }

    .rows li {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding-block: 0.4375rem;
    }

    .rows li + li {
      border-block-start: 1px solid var(--line);
    }

    /* A wide card has the room for its lines side by side. */
    .card[data-full] .rows {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
      gap: 0 1.5rem;
    }

    .card[data-full] .rows li + li {
      border-block-start: 0;
    }

    .two-lines {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
    }

    .two-lines span {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .time {
      white-space: nowrap;
    }

    .more {
      align-self: center;
    }

    /* What happened in the workspace: a line down the entries. */
    .timeline {
      margin: 0;
      padding: 0.25rem 1rem 0;
      list-style: none;
    }

    .timeline li {
      position: relative;
      display: flex;
      gap: 0.6875rem;
      padding-block-end: 0.875rem;
    }

    .timeline li:not(:last-child)::before {
      content: '';
      position: absolute;
      inset-block: 1.75rem 0.125rem;
      inset-inline-start: 0.71875rem;
      width: 1px;
      background: var(--line);
    }

    .timeline .tile {
      width: 1.5rem;
      height: 1.5rem;
      border-radius: 50%;
    }

    .timeline .tile .icon {
      width: 0.8125rem;
      height: 0.8125rem;
    }

    .timeline .what {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .card footer {
      padding: 0.375rem 0.5rem;
      border-block-start: 1px solid var(--line);
    }

    .empty {
      padding: 0 1rem 1rem;
    }

    ui-dialog .timeline {
      padding-inline: 0;
    }

    /* The cards to choose from, in the drawer: a handle, the app's icon, and a switch named by the card. */
    .choices {
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
      margin: 0 -0.5rem;
      padding: 0;
      list-style: none;
      user-select: none;
    }

    .choice {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.5rem;
      border-radius: 0.5rem;
    }

    .choice[data-dragged] {
      background: color-mix(in srgb, currentcolor 8%, transparent);
    }

    .choice ui-switch {
      flex: 1;
      min-width: 0;
    }

    .grip {
      display: grid;
      place-items: center;
      flex: none;
      width: 1.75rem;
      height: 1.75rem;
      padding: 0;
      border: 0;
      border-radius: 0.375rem;
      background: none;
      color: inherit;
      cursor: grab;
      opacity: 0.55;
      touch-action: none;
    }

    .grip:hover,
    .grip:focus-visible {
      background: color-mix(in srgb, currentcolor 8%, transparent);
      opacity: 1;
    }

    .grip:focus-visible {
      outline: 2px solid var(--accent);
    }

    /* The notifications in their drawer: a row each, the whole row its button. */
    .notices {
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
      margin: 0 -0.5rem;
      padding: 0;
      list-style: none;
    }

    .notices button {
      display: flex;
      gap: 0.6875rem;
      align-items: start;
      width: 100%;
      padding: 0.5rem;
      border: 0;
      border-radius: 0.5rem;
      background: none;
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }

    .notices button:hover {
      background: color-mix(in srgb, currentcolor 6%, transparent);
    }

    .notices .tile {
      width: 1.5rem;
      height: 1.5rem;
      border-radius: 50%;
    }

    .notices .tile .icon {
      width: 0.8125rem;
      height: 0.8125rem;
    }

    .notices .what {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .notices .new {
      flex: none;
      padding: 0.0625rem 0.4375rem;
      border-radius: 1rem;
      background: color-mix(in srgb, var(--accent) 14%, transparent);
      color: var(--accent);
      font-size: 0.75rem;
      font-weight: 600;
    }

    :focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    @container home (max-width: 62rem) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    @container home (max-width: 44rem) {
      .stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-auto-rows: 1fr;
        grid-auto-flow: row;
      }

      .cards {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `;

  /** The user's name. */
  declare name: string;
  declare tenant: Tenant | null;
  declare apps: readonly AppRecord[];
  /** The apps' ids in the navigation's order, which is the order of their numbers, actions and cards. */
  declare order: readonly string[];
  /** What the user may start in the apps. */
  declare actions: readonly ShellAction[];
  /** The instance's apps are fixed: a tenant without apps gets none by its administrators. */
  declare fixedApps: boolean;
  /** What the apps' cards get as their host, with each app's files. */
  declare host: ShellHost | null;
  /** Whether the page is the one shown: its cards load whenever it becomes that. */
  declare shown: boolean;
  declare cards: readonly ShownCard[];
  /** The tenant's latest events, the newest first. */
  declare events: readonly AppEvent[];
  /** Whether the cards beyond the page's rows show too. */
  declare expanded: boolean;
  declare activityOpen: boolean;
  /** What was addressed to the user in the tenant, the latest: the shell's, as its bell has them. */
  declare notifications: readonly EventNotification[];
  /** The shell's own numbers of the tenant; `null` until they are loaded. */
  declare numbers: {
    unread: number;
    recent: number;
    members: number;
    administrators: number;
    groups: number;
  } | null;
  declare notificationsOpen: boolean;
  /** The user's own choice of the cards. */
  declare layout: DashboardLayout;
  declare customizing: boolean;
  /** Whether the cards and the user's layout were loaded once: only then the page knows that it has no cards. */
  declare ready: boolean;
  /** What a move by the keyboard did, for assistive tech. */
  declare announcement: string;

  constructor() {
    super();

    this.name = '';
    this.tenant = null;
    this.apps = [];
    this.order = [];
    this.actions = [];
    this.fixedApps = false;
    this.host = null;
    this.shown = false;
    this.cards = [];
    this.events = [];
    this.notifications = [];
    this.numbers = null;
    this.expanded = false;
    this.activityOpen = false;
    this.notificationsOpen = false;
    this.layout = noLayout;
    this.customizing = false;
    this.ready = false;
    this.announcement = '';
  }

  override updated(changed: Map<string, unknown>) {
    if (this.shown && (changed.has('shown') || changed.has('apps') || changed.has('tenant'))) {
      void this.#loadEvents();

      void Promise.all([this.#loadCards(), this.#loadLayout()]).then(() => {
        this.ready = true;
      });
    }

    // A notification that came or was read changes the shell's number of them.
    if (this.shown && changed.has('notifications') && !changed.has('shown')) {
      void this.#loadEvents();
    }

    if (changed.has('tenant') || changed.has('host')) {
      this.#followEvents();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#endEvents?.();
    this.#endEvents = undefined;
    this.#followed = '';
  }

  /** The tenant whose events the page listens to, and the function that ends it. */
  #followed = '';
  #endEvents: (() => void) | undefined;

  /** While the page is shown, an event of any app brings the activity and the cards up to date. */
  #followEvents() {
    const tenant = this.host?.tenant.id ?? '';

    if (tenant === this.#followed || !this.host) {
      return;
    }

    this.#endEvents?.();
    this.#followed = tenant;

    this.#endEvents = onEvent(tenant, this.host.user.id, '*', () => {
      if (this.shown) {
        void this.#loadCards();
        void this.#loadEvents();
      }
    });
  }

  async #loadEvents() {
    const tenant = this.host?.tenant.id;

    if (tenant === undefined) {
      return;
    }

    try {
      const since = new Date(Date.now() - DAY).toISOString();

      const [events, numbers, { members, administrators, groups }] = await Promise.all([
        backend().events.latest(tenant, ACTIVITY_COUNT),
        backend().events.numbers(tenant, this.host?.user.id ?? '', since),
        backend().tenants.counts(tenant),
      ]);

      if (tenant === this.host?.tenant.id) {
        this.events = events;
        this.numbers = { ...numbers, members, administrators, groups };
      }
    } catch (error) {
      console.error('The activity could not be loaded.', error);
    }
  }

  /** The load whose answers count: a later one drops those of the one before. */
  #load = 0;

  /** An app's place: the navigation's, an app that is not in it after the others. */
  #placeOf(app: AppRecord): number {
    const at = this.order.indexOf(app.id);

    return at === -1 ? this.order.length : at;
  }

  /** The cards of the tenant's apps, in the apps' order, an app's by their priority; each then with its content. */
  async #loadCards() {
    const { apps, host } = this;
    const load = ++this.#load;

    if (!host) {
      return;
    }

    const found = await Promise.all(apps.map(async (app) => {
      try {
        return ((await loadAppModule(app.module)).cards ?? []).map((card): ShownCard => ({ app, card }));
      } catch (error) {
        console.error(`The cards of the app "${app.id}" could not be loaded.`, error);

        return [];
      }
    }));

    if (load !== this.#load) {
      return;
    }

    const before = new Map(this.cards.map((card) => [keyOf(card), card]));

    // What a card showed stays until its new content is there: no flicker when the user comes back.
    this.cards = found
      .flat()
      .sort((a, b) =>
        this.#placeOf(a.app) - this.#placeOf(b.app)
        || a.app.name.localeCompare(b.app.name)
        || (b.card.priority ?? 0) - (a.card.priority ?? 0)
      )
      .map((card) => ({ ...card, ...before.get(keyOf(card)), app: card.app, card: card.card }));

    const { close: _, ...rest } = host;

    for (const { app, card } of this.cards) {
      const set = (result: Pick<ShownCard, 'content' | 'error'>) => {
        if (load === this.#load) {
          this.cards = this.cards.map((shown) => (shown.card === card ? { app, card, ...result } : shown));
        }
      };

      const appHost = {
        ...rest,
        route: linkRouteOf(`${host.tenant.slug}/${app.id}`),
        files: appFilesOf(host.tenant.id, app.id),
        events: appEventsOf(host.tenant.id, host.user.id, app.id),
      };

      void (async () => card.load(appHost))().then(
        (content) => set({ content }),
        (error: unknown) => {
          console.error(`The card "${card.id}" of the app "${app.id}" failed.`, error);
          set({ error: messageOf(error) });
        },
      );
    }
  }

  override render() {
    const { tenant } = this;

    if (!tenant) {
      return nothing;
    }

    // The shell's own numbers, the same in every tenant, whatever its apps.
    const stats = this.apps.length === 0 ? [] : this.#ownTiles(tenant);

    const { placed, hidden } = this.ready ? this.#placedCards() : { placed: [], hidden: 0 };

    // Without any card the numbers take the cards' place, two by two, beside the activity.
    const square = this.ready && stats.length > 0 && placed.length === 0 && hidden === 0 && !this.expanded;

    const numbers = stats.length > 0
      ? html`
        <section class="stats" ?data-square=${square} aria-label="Numbers">
          ${stats.map((stat) => this.#stat(stat))}
        </section>
      `
      : nothing;

    return html`
      <div class="page">
        <h1 class="title">Dashboard</h1>
        ${this.#head(tenant)}
        ${square ? nothing : numbers}
        <div class="layout">
          <div class="main">
            ${square ? numbers : nothing}
            ${
      this.apps.length === 0
        ? this.#noApps(tenant)
        : placed.length === 0
        ? nothing
        : html`<div class="cards">${placed.map((card) => this.#card(tenant, card))}</div>`
    }
            ${
      hidden > 0 || this.expanded
        ? html`
              <ui-button class="more" type="button" variant="link" @click=${() => (this.expanded = !this.expanded)}>
                ${this.expanded ? 'Show fewer cards' : hidden === 1 ? 'Show 1 more card' : `Show ${hidden} more cards`}
              </ui-button>
            `
        : nothing
    }
          </div>
          ${this.#activity()}
        </div>
      </div>
      <ui-dialog
        surface="drawer"
        heading="Activity"
        subheading=${`What happened in ${tenant.name}`}
        closedby="any"
        ?open=${this.activityOpen}
        @toggle=${this.#activityToggled}
      >
        ${this.activityOpen ? this.#timeline(this.events) : nothing}
      </ui-dialog>
      <ui-dialog
        surface="drawer"
        heading="Notifications"
        subheading="What was addressed to you"
        closedby="any"
        ?open=${this.notificationsOpen}
        @toggle=${this.#notificationsToggled}
      >
        ${this.notificationsOpen ? this.#notificationList(tenant) : nothing}
      </ui-dialog>
      <ui-dialog
        surface="drawer"
        heading="Customize dashboard"
        subheading="Which cards you see, and in what order"
        closedby="any"
        ?open=${this.customizing}
        @toggle=${this.#customizingToggled}
      >
        ${this.customizing ? this.#cardList() : nothing}
        <ui-button slot="footer" type="button" ?disabled=${!this.#isCustomized} @click=${this.#resetLayout}>
          Reset
        </ui-button>
        <ui-button slot="footer" type="button" variant="primary" @click=${() => (this.customizing = false)}>
          Done
        </ui-button>
      </ui-dialog>
    `;
  }

  /**
   * The cards of the grid, in rows of two small cards or one wide one, as many rows as the page holds (all of them
   * once expanded). In the dashboard's own order the first wide card is on top; in the user's order every card is
   * at its place. A small card alone in its row (before a wide one, or the last) takes the row. Cards that have
   * nothing to show and those the user hid are left out. `hidden`: how many more there are.
   */
  #placedCards(): { placed: PlacedCard[]; hidden: number } {
    const isEmpty = ({ content }: ShownCard) => content?.kind === 'list' && content.items.length === 0;
    const isWide = ({ card }: ShownCard) => card.size === 'wide';

    const candidates = this.#ordered().filter((shown) => !isEmpty(shown) && !this.layout.hidden.includes(keyOf(shown)));

    const onTop = this.layout.cards.length === 0 ? candidates.find(isWide) : undefined;
    const cards = onTop ? [onTop, ...candidates.filter((shown) => shown !== onTop)] : candidates;
    const rows: PlacedCard[][] = [];
    let open: PlacedCard[] | undefined;

    for (const shown of cards) {
      if (isWide(shown)) {
        // A small card before it stays alone in its row.
        if (open?.[0]) {
          open[0].full = true;
        }

        open = undefined;
        rows.push([{ shown, full: true }]);
      } else if (open) {
        open.push({ shown, full: false });
        open = undefined;
      } else {
        open = [{ shown, full: false }];
        rows.push(open);
      }
    }

    if (open?.[0]) {
      open[0].full = true;
    }

    const placed = (this.expanded ? rows : rows.slice(0, CARD_ROWS)).flat();

    return { placed, hidden: cards.length - placed.length };
  }

  /** The user's own layout of the tenant's cards. */
  async #loadLayout() {
    const { host } = this;

    if (!host) {
      return;
    }

    try {
      const layout = await backend().dashboard.layout(host.tenant.id, host.user.id);

      if (host.tenant.id === this.host?.tenant.id) {
        this.layout = layout;
      }
    } catch (error) {
      console.error('The dashboard\'s layout could not be loaded.', error);
    }
  }

  /** A new layout, shown at once and kept. */
  #saveLayout(layout: DashboardLayout) {
    const { host } = this;

    this.layout = layout;

    if (host) {
      backend().dashboard.saveLayout(host.tenant.id, host.user.id, layout).catch((error: unknown) =>
        console.error('The dashboard\'s layout could not be saved.', error)
      );
    }
  }

  /** The cards in the user's order: the listed ones first, then the others in the dashboard's own. */
  #ordered(): ShownCard[] {
    const placeOf = (shown: ShownCard) => {
      const at = this.layout.cards.indexOf(keyOf(shown));

      return at === -1 ? Infinity : at;
    };

    // The sort is stable: cards that are not listed keep their order.
    return this.cards.toSorted((a, b) => {
      const [first, second] = [placeOf(a), placeOf(b)];

      return first === second ? 0 : first - second;
    });
  }

  get #isCustomized(): boolean {
    return this.layout.cards.length > 0 || this.layout.hidden.length > 0;
  }

  readonly #resetLayout = () => this.#saveLayout(noLayout);

  readonly #customizingToggled = (event: Event) => {
    if (event.target === event.currentTarget) {
      this.customizing = (event.currentTarget as HTMLElement & { open: boolean }).open;
    }
  };

  /** Shows or hides a card. */
  #setShown(key: string, shown: boolean) {
    const hidden = this.layout.hidden.filter((each) => each !== key);

    this.#saveLayout({ cards: this.layout.cards, hidden: shown ? hidden : [...hidden, key] });
  }

  /** Puts a card at another place among all of them, which are listed from then on. */
  #moveCard(key: string, to: number) {
    const keys = this.#ordered().map(keyOf);
    const from = keys.indexOf(key);
    const place = Math.max(0, Math.min(keys.length - 1, to));

    if (from === -1 || from === place) {
      return;
    }

    keys.splice(place, 0, ...keys.splice(from, 1));
    this.#saveLayout({ cards: keys, hidden: this.layout.hidden });
  }

  /** A card's handle is dragged: the card follows the pointer, row by row. */
  readonly #dragStarted = (event: PointerEvent) => {
    const key = (event.currentTarget as HTMLElement).dataset['key'] ?? '';

    if (event.button !== 0) {
      return;
    }

    event.preventDefault();

    const moved = ({ clientY }: PointerEvent) => {
      const rows = [...this.renderRoot.querySelectorAll<HTMLElement>('.choice')];

      const over = rows.findIndex((row) => {
        const { top, bottom } = row.getBoundingClientRect();

        return clientY >= top && clientY < bottom;
      });

      if (over !== -1) {
        this.#moveCard(key, over);
      }
    };

    const ended = () => {
      removeEventListener('pointermove', moved);
      removeEventListener('pointerup', ended);
      removeEventListener('pointercancel', ended);
      this.#dragged = '';
      this.requestUpdate();
    };

    // On the window, not captured by the handle: the handle's row is moved in the list while it is dragged.
    addEventListener('pointermove', moved);
    addEventListener('pointerup', ended);
    addEventListener('pointercancel', ended);
    this.#dragged = key;
    this.requestUpdate();
  };

  /** The card whose handle is dragged. */
  #dragged = '';

  /** Alt and an arrow on a card's handle move the card. */
  readonly #handleKey = (event: KeyboardEvent) => {
    const handle = event.currentTarget as HTMLElement;
    const key = handle.dataset['key'] ?? '';
    const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;

    if (!event.altKey || step === 0) {
      return;
    }

    event.preventDefault();

    const cards = this.#ordered();
    const from = cards.findIndex((shown) => keyOf(shown) === key);
    const to = Math.max(0, Math.min(cards.length - 1, from + step));

    this.#moveCard(key, to);
    this.announcement = `${cards[from]?.card.title ?? ''}, place ${to + 1} of ${cards.length}`;
    void this.updateComplete.then(() => handle.focus());
  };

  /** Every card of the user's apps in the drawer: a handle to move it, and a switch to show it. */
  #cardList() {
    const cards = this.#ordered();

    return html`
      <ul class="choices">
        ${
      repeat(cards, keyOf, (shown) => {
        const key = keyOf(shown);
        const { app, card } = shown;

        return html`
          <li class="choice" ?data-dragged=${key === this.#dragged}>
            <button
              class="grip"
              type="button"
              data-key=${key}
              aria-label=${`Move ${card.title}`}
              aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
              @pointerdown=${this.#dragStarted}
              @keydown=${this.#handleKey}
            >
              <span class="icon" style=${`mask-image: ${settingsIcons.grip}`}></span>
            </button>
            <span class="tile"><span class="icon" style=${`mask-image: ${
          app.icon || settingsIcons.apps
        }`}></span></span>
            <ui-switch
              label=${card.title}
              description=${app.name}
              .checked=${!this.layout.hidden.includes(key)}
              @change=${(event: Event) =>
          this.#setShown(key, (event.currentTarget as HTMLElement & { checked: boolean }).checked)}
            ></ui-switch>
          </li>
        `;
      })
    }
      </ul>
      ${cards.length === 0 ? html`<p class="muted">Your apps have no cards.</p>` : nothing}
      <span class="title" role="status">${this.announcement}</span>
    `;
  }

  /**
   * The tenant's name (without apps: a greeting), and what the user may start in the apps: the first few as
   * buttons, the rest in a menu.
   */
  #head(tenant: Tenant) {
    const now = new Date();
    const hour = now.getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const date = now.toLocaleDateString(currentLocale(), { weekday: 'long', month: 'long', day: 'numeric' });
    const firstName = this.name.split(/[\s@]/)[0] ?? '';

    // A greeting only where there is nothing else yet: it reads oddly on a page the user comes back to all day.
    const welcomes = this.apps.length === 0;

    const actions = this.actions.toSorted((a, b) =>
      this.#placeOf(a.app) - this.#placeOf(b.app) || (b.action.priority ?? 0) - (a.action.priority ?? 0)
    );

    const start = ({ app, action }: ShellAction) => this.#open(`${tenant.slug}/${app.id}/${action.path}`);
    const iconOf = ({ app, action }: ShellAction) => action.icon || app.icon || settingsIcons.apps;

    const more: MenuEntry[] = actions.slice(ACTION_COUNT).map((action) => ({
      label: action.action.label,
      icon: iconOf(action),
      onSelect: () => start(action),
    }));

    return html`
      <header class="head">
        <div>
          <p class="greeting">${welcomes ? `${greeting}${firstName ? `, ${firstName}` : ''}` : tenant.name}</p>
          <p class="lead">${welcomes ? `${date} · ${tenant.name}` : date}</p>
        </div>
        ${
      actions.length > 0 || this.cards.length > 0
        ? html`
            <div class="actions">
              ${
          actions.slice(0, ACTION_COUNT).map(
            (action, index) =>
              html`
                    <ui-button type="button" variant=${index === 0 ? 'primary' : 'secondary'} @click=${() =>
                start(action)}>
                      <span class="action">
                        <span class="icon" style=${`mask-image: ${iconOf(action)}`}></span>${action.action.label}
                      </span>
                    </ui-button>
                  `,
          )
        }
              ${
          more.length > 0 ? html`<ui-menu-button .items=${more} placement="bottom-end">More</ui-menu-button>` : nothing
        }
              ${
          this.cards.length > 0
            ? html`
                  <ui-button type="button" variant="subtle" @click=${() => (this.customizing = true)}>
                    <span class="action">
                      <span class="icon" style=${`mask-image: ${settingsIcons.customize}`}></span>Customize
                    </span>
                  </ui-button>
                `
            : nothing
        }
            </div>
          `
        : nothing
    }
      </header>
    `;
  }

  /**
   * The shell's own numbers: the user's unread notifications, what happened in the tenant in a day, the apps the
   * user has there and its members. The last two lead to their pages of the administration, for an administrator.
   */
  #ownTiles(tenant: Tenant): NumberTile[] {
    const admin = tenant.role === 'admin';
    const members = this.numbers?.members;
    const administrators = this.numbers?.administrators ?? 0;
    const groups = this.numbers?.groups ?? 0;

    const number = new Intl.NumberFormat(currentLocale());
    const unread = this.numbers?.unread;
    const recent = this.numbers?.recent;
    const [latest] = this.events;

    return [
      {
        title: 'Notifications',
        icon: settingsIcons.bell,
        value: unread === undefined ? '–' : number.format(unread),
        line: html`<span class="rest">${
          unread === undefined ? '' : unread === 0 ? 'All read' : 'unread, for you'
        }</span>`,
        open: () => (this.notificationsOpen = true),
      },
      {
        title: 'Activity',
        icon: settingsIcons.activity,
        value: recent === undefined ? '–' : number.format(recent),
        line: html`
          <span class="rest">
            ${
          recent === undefined
            ? ''
            : latest
            ? `in 24 hours · last ${agoText(latest.time, currentLocale())}`
            : 'in 24 hours'
        }
          </span>
        `,
        open: () => (this.activityOpen = true),
      },
      {
        title: 'Apps',
        icon: settingsIcons.apps,
        value: number.format(this.apps.length),
        line: html`<span class="rest">for you in this workspace</span>`,
        ...(admin ? { open: () => this.#open(`${tenant.slug}/desk/admin/workspace/apps`) } : {}),
      },
      {
        title: 'Members',
        icon: settingsIcons.members,
        value: members === undefined ? '–' : number.format(members),
        line: html`
          <span class="rest">
            ${
          members === undefined
            ? ''
            : `${number.format(administrators)} ${administrators === 1 ? 'administrator' : 'administrators'} · ${
              number.format(groups)
            } ${groups === 1 ? 'group' : 'groups'}`
        }
          </span>
        `,
        ...(admin ? { open: () => this.#open(`${tenant.slug}/desk/admin/workspace/members`) } : {}),
      },
    ];
  }

  /** A number as a tile: a button to what it counts, or only to read. */
  #stat({ title, icon, value, line, open }: NumberTile) {
    const content = html`
      <span class="stat-top">
        ${title}
      </span>
      <span class="stat-value">${value}</span>
      <span class="stat-line">${line}</span>
      <span class="mark" style=${`mask-image: ${icon}`}></span>
    `;

    return open
      ? html`<button class="stat" type="button" @click=${open}>${content}</button>`
      : html`<div class="stat">${content}</div>`;
  }

  /** The user's latest notifications in the drawer, each leading to its app. */
  #notificationList(tenant: Tenant) {
    const appOf = (id: string) => this.apps.find((app) => app.id === id);

    const choose = (id: string, app: string) => {
      this.notificationsOpen = false;
      this.dispatchEvent(new CustomEvent('desk-read', { detail: [id] }));

      if (appOf(app)) {
        this.#open(`${tenant.slug}/${app}`);
      }
    };

    if (this.notifications.length === 0) {
      return html`<div class="muted">Nothing for you yet.</div>`;
    }

    return html`
      <ul class="notices">
        ${
      this.notifications.map(
        ({ event: { id, app, actor, text, time }, read }) =>
          html`
            <li>
              <button type="button" @click=${() => choose(id, app)}>
                <span class="tile">
                  <span class="icon" style=${`mask-image: ${appOf(app)?.icon || settingsIcons.apps}`}></span>
                </span>
                <span class="what">
                  <span class="strong">${actor?.name || 'Somebody'}</span> ${text}
                  <br /><span class="muted">${appOf(app)?.name ?? app} · ${agoText(time, currentLocale())}</span>
                </span>
                ${read ? nothing : html`<span class="new">New</span>`}
              </button>
            </li>
          `,
      )
    }
      </ul>
    `;
  }

  /** An app's card in the shell's frame: the app's icon, the card's title, the way to the app, the content. */
  #card(tenant: Tenant, { shown: { app, card, content, error }, full }: PlacedCard) {
    return html`
      <article class="card" ?data-full=${full}>
        <header>
          <span class="tile"><span class="icon" style=${`mask-image: ${app.icon || settingsIcons.apps}`}></span></span>
          <h2>${card.title}</h2>
          <ui-button
            type="button"
            variant="link"
            size="small"
            aria-label=${`Open ${app.name}`}
            @click=${() => this.#open(`${tenant.slug}/${app.id}`)}
          >
            ${app.name}
            <span class="icon" style=${`mask-image: ${settingsIcons.arrow}`}></span>
          </ui-button>
        </header>
        ${
      error !== undefined
        ? html`<div class="card-body muted failed">${error}</div>`
        : content === undefined
        ? html`<div class="card-body muted">Loading…</div>`
        : this.#content(content)
    }
      </article>
    `;
  }

  /** A card's content in the shell's look, by its kind. */
  #content(content: DashboardContent) {
    switch (content.kind) {
      case 'meters':
        return html`
          <div class="card-body">
            ${
          content.items.map(
            ({ label, value, max, text, tone }) =>
              html`<ui-meter label=${label} value=${value} max=${max} value-text=${text ?? ''} tone=${
                tone ?? 'info'
              }></ui-meter>`,
          )
        }
          </div>
        `;

      case 'numbers':
        return html`
          <div class="card-body">
            <div class="numbers">
              ${
          content.items.map(
            ({ value, label }) =>
              html`
                    <div>
                      <div class="number">${value}</div>
                      <div class="muted">${label}</div>
                    </div>
                  `,
          )
        }
            </div>
          </div>
        `;

      case 'list':
        return content.items.length === 0
          ? html`<div class="card-body muted">${content.empty ?? 'Nothing yet.'}</div>`
          : html`
            <ul class="rows">
              ${
            content.items.slice(0, LIST_LINES).map(
              ({ label, detail, time }) =>
                html`
                    <li>
                      <span class="two-lines">
                        <span>${label}</span>
                        ${detail ? html`<span class="muted">${detail}</span>` : nothing}
                      </span>
                      ${time ? html`<span class="muted time">${time}</span>` : nothing}
                    </li>
                  `,
            )
          }
            </ul>
          `;

      case 'element':
        return html`<div class="card-body">${content.element}</div>`;
    }
  }

  /** A tenant without apps: who may add some reads how, anybody else whom to ask. */
  #noApps(tenant: Tenant) {
    const adds = tenant.role === 'admin' && !this.fixedApps;

    return html`
      <article class="card">
        <ui-status-view
          kind="empty"
          heading=${adds ? 'Add your first apps' : 'No apps yet'}
          message=${
      adds
        ? 'Apps bring the workspace to life: each adds its pages to the navigation and its cards to this dashboard.'
        : this.fixedApps
        ? 'This workspace has no apps.'
        : 'Ask an administrator of the workspace to add apps.'
    }
          action-label=${adds ? 'Add apps' : ''}
          @action=${() => this.#open(`${tenant.slug}/desk/admin/workspace/apps`)}
        ></ui-status-view>
      </article>
    `;
  }

  /** What happened in the workspace lately; all of it in a drawer. */
  #activity() {
    return html`
      <aside class="card" aria-label="Activity">
        <header><h2>Activity</h2></header>
        ${
      this.events.length === 0
        ? html`<div class="empty muted">Nothing happened yet.</div>`
        : this.#timeline(this.events.slice(0, ACTIVITY_SHOWN))
    }
        ${
      this.events.length > ACTIVITY_SHOWN
        ? html`
              <footer>
                <ui-button type="button" variant="link" @click=${() => (this.activityOpen = true)}>
                  Show all activity
                </ui-button>
              </footer>
            `
        : nothing
    }
      </aside>
    `;
  }

  #timeline(events: readonly AppEvent[]) {
    const appOf = (id: string) => this.apps.find((app) => app.id === id);

    return html`
      <ul class="timeline">
        ${
      events.map(
        ({ app, actor, text, time }) =>
          html`
            <li>
              <span class="tile">
                <span class="icon" style=${`mask-image: ${appOf(app)?.icon || settingsIcons.apps}`}></span>
              </span>
              <span class="what">
                <span class="strong">${actor?.name || 'Somebody'}</span> ${text}
                <br /><span class="muted">${appOf(app)?.name ?? app} · ${agoText(time, currentLocale())}</span>
              </span>
            </li>
          `,
      )
    }
      </ul>
    `;
  }

  #activityToggled(event: Event) {
    const dialog = event.currentTarget as HTMLElementTagNameMap['ui-dialog'];

    // Not a `toggle` of something inside it.
    if (event.target === dialog) {
      this.activityOpen = dialog.open;
    }
  }

  #notificationsToggled(event: Event) {
    const dialog = event.currentTarget as HTMLElementTagNameMap['ui-dialog'];

    if (event.target === dialog) {
      this.notificationsOpen = dialog.open;
    }
  }

  #open(path: string) {
    this.dispatchEvent(new CustomEvent('desk-open', { detail: path }));
  }
}

customElements.define('desk-home-page', DeskHomePage);
