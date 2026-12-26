import { css, html, LitElement, nothing } from 'lit';

import 'picoui/app-frame';
import 'picoui/badge';
import 'picoui/button';
import 'picoui/heading';
import 'picoui/meter';
import 'picoui/page-header';
import 'picoui/tabs';
import 'picoui/text';

import { appFilesOf } from './app-files.js';
import type { AppEvent, AppRecord, DashboardCard, DashboardContent, ShellHost } from './apps.js';
import { loadAppModule, messageOf } from './apps.js';
import { backend } from './backend.js';
import { agoText, appEventsOf, onEvent } from './events.js';
import { linkRouteOf } from './routes.js';
import { currentLocale } from './settings.js';
import { settingsIcons } from './settings-icons.js';
import type { Tenant } from './tenants.js';

/** A place the user was at, or an item an app had lately. */
type Sample = { app: string; label: string; time: string };

/** A card of an app, with what it loaded so far: neither content nor error while it loads. */
type ShownCard = { app: AppRecord; card: DashboardCard; content?: DashboardContent; error?: string };

// A draft of the page: its looks and its layout. The apps and their cards are real; what the user did last, the
// activity and the workspace's numbers are made up, until the page gets its behavior.
const continueSamples: readonly Sample[] = [
  { app: 'Notes', label: 'Launch plan', time: '10 minutes ago' },
  { app: 'Files', label: 'Contracts', time: '2 hours ago' },
  { app: 'Administration', label: 'Members', time: 'Yesterday' },
];

const adminSamples: readonly { value: string; label: string }[] = [
  { value: '4', label: 'Members' },
  { value: '2', label: 'Groups' },
  { value: '1', label: 'App to install' },
];

type Gauge = { label: string; value: number; max: number; text: string; tone?: string };

/** What the workspace uses of what it has. */
const usageSamples: readonly Gauge[] = [
  { label: 'Storage', value: 3.2, max: 10, text: '3.2 of 10 GB' },
  { label: 'Members', value: 4, max: 25, text: '4 of 25 seats', tone: 'success' },
  { label: 'Apps installed', value: 3, max: 4, text: '3 of 4' },
  { label: 'Mount points', value: 9, max: 10, text: '9 of 10', tone: 'danger' },
];

/** The storage by what uses it. */
const storageSamples: readonly Gauge[] = [
  { label: 'Files', value: 2.4, max: 3.2, text: '2.4 GB' },
  { label: 'Notes', value: 0.5, max: 3.2, text: '0.5 GB' },
  { label: 'Profile pictures', value: 0.3, max: 3.2, text: '0.3 GB' },
];

/** How many events "Activity" lists. */
const ACTIVITY_COUNT = 50;

/** The view of an app's cards: its id in the rail. */
const APP_VIEW = 'app:';

/**
 * A tenant's start page, the dashboard, in place of the cockpit's own: an app frame with a rail of its views:
 * "Overview" (a greeting, where the user was last, the first card of each app), a view per app with cards (all of
 * its cards), "Activity" (what happened in the workspace) and "Workspace" (two tabs: what it uses, as meters,
 * and an administrator's numbers). Fires `desk-open` (its detail a path) for an app or a page of the shell.
 */
class DeskHomePage extends LitElement {
  static override properties = {
    name: {},
    tenant: { attribute: false },
    apps: { attribute: false },
    host: { attribute: false },
    shown: { type: Boolean },
    view: { state: true },
    cards: { state: true },
    events: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100%;
      --accent: var(--ui-color-accent, currentcolor);
      --line: color-mix(in srgb, currentcolor 14%, transparent);
    }

    ui-app-frame {
      height: 100%;
    }

    .scroller {
      overflow: auto;
      overscroll-behavior: none;
    }

    .page {
      display: flex;
      flex-direction: column;
      gap: 2rem;
      box-sizing: border-box;
      max-width: 72rem;
      margin-inline: auto;
      padding: 2rem 1.5rem 3rem;
      container: home / inline-size;
    }

    .icon {
      display: block;
      flex: none;
      width: 1.25rem;
      height: 1.25rem;
      background: currentcolor;
      mask: center / contain no-repeat;
    }

    /* The greeting: a band in a tint of the accent. */
    .hero {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      justify-content: space-between;
      gap: 1.5rem;
      padding: 2rem;
      border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
      border-radius: 1rem;
      background:
        radial-gradient(60rem 14rem at 100% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent),
        color-mix(in srgb, var(--accent) 5%, transparent);
    }

    .date {
      margin-block-end: 0.5rem;
      font-size: 0.8125rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      opacity: 0.6;
    }

    .hero ui-heading {
      margin-block-end: 0.375rem;
    }

    .where {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      opacity: 0.8;
    }

    .caption {
      margin: 0 0 0.75rem;
      font-size: 0.8125rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      opacity: 0.6;
    }

    /* Where the user was last: a row of chips. */
    .continue {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .chip {
      display: flex;
      flex: 1 1 14rem;
      align-items: center;
      gap: 0.75rem;
      min-width: 0;
      padding: 0.75rem 1rem;
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      background: none;
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }

    .chip:hover {
      border-color: color-mix(in srgb, var(--accent) 60%, transparent);
      background: color-mix(in srgb, var(--accent) 5%, transparent);
    }

    .chip .arrow {
      margin-inline-start: auto;
      opacity: 0.4;
    }

    .two-lines {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .two-lines span {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .strong {
      font-weight: 600;
    }

    .small {
      font-size: 0.8125rem;
      opacity: 0.65;
    }

    .tile {
      display: grid;
      flex: none;
      place-items: center;
      width: 2.5rem;
      height: 2.5rem;
      border-radius: 0.625rem;
      background: color-mix(in srgb, var(--accent) 12%, transparent);
      color: var(--accent);
    }

    .chip .tile,
    .chip-tile {
      width: 2.25rem;
      height: 2.25rem;
    }

    .two-lines .description {
      display: -webkit-box;
      overflow: hidden;
      white-space: normal;
      font-size: 0.8125rem;
      opacity: 0.65;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }

    /* The apps' cards. */
    .cards {
      display: grid;
      /* The cards share the row's width: a few of them leave no empty columns. */
      grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr));
      gap: 1rem;
    }

    .card {
      display: flex;
      flex-direction: column;
      min-width: 0;
      border: 1px solid var(--line);
      border-radius: 0.875rem;
    }

    .card[data-size='wide'] {
      grid-column: span 2;
    }

    .card header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.875rem 0.5rem 0.875rem 1rem;
      border-block-end: 1px solid var(--line);
    }

    .card header .tile {
      width: 2rem;
      height: 2rem;
    }

    .card header ui-button {
      margin-inline-start: auto;
    }

    .card-body {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 1rem;
      padding: 1.25rem;
    }

    .card-body.flush {
      padding: 0;
    }

    .card .numbers {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem 2rem;
    }

    .card .failed {
      color: var(--ui-color-danger, #b42318);
    }

    .recent {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .recent li {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.625rem 1rem;
    }

    .recent li + li {
      border-block-start: 1px solid var(--line);
    }

    .recent .time {
      margin-inline-start: auto;
      white-space: nowrap;
    }

    /* For an administrator: the workspace's numbers. */
    .admin {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 2rem;
      padding: 1.25rem 1.5rem;
      border: 1px dashed var(--line);
      border-radius: 0.875rem;
    }

    .number {
      font-size: 1.5rem;
      font-weight: 600;
      line-height: 1.2;
    }

    .admin ui-button {
      margin-inline-start: auto;
    }

    ui-tab-panel {
      padding-block-start: 1.5rem;
    }

    .panel {
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    /* A box of meters, one below the other. */
    .box {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1.25rem;
      border: 1px solid var(--line);
      border-radius: 0.875rem;
    }

    .halves {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
      gap: 2rem;
    }

    /* What happened in the workspace: a line down the entries. */
    .activity {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .activity li {
      position: relative;
      display: flex;
      gap: 0.875rem;
      padding-block-end: 1.25rem;
    }

    .activity li:not(:last-child)::before {
      content: '';
      position: absolute;
      inset-block: 2.25rem 0;
      inset-inline-start: 1.125rem;
      width: 1px;
      background: var(--line);
    }

    :focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    @container home (max-width: 48rem) {
      .card[data-size='wide'] {
        grid-column: auto;
      }
    }
  `;

  /** The user's name. */
  declare name: string;
  declare tenant: Tenant | null;
  declare apps: readonly AppRecord[];
  /** What the apps' cards get as their host, with each app's files. */
  declare host: ShellHost | null;
  /** Whether the page is the one shown: its cards load whenever it becomes that. */
  declare shown: boolean;
  declare cards: readonly ShownCard[];
  /** The tenant's latest events, the newest first: the view "Activity". */
  declare events: readonly AppEvent[];
  /** The view shown: `overview`, `activity`, `workspace`, or an app's (`app:<id>`). */
  declare view: string;

  constructor() {
    super();

    this.name = '';
    this.tenant = null;
    this.apps = [];
    this.view = 'overview';
    this.host = null;
    this.shown = false;
    this.cards = [];
    this.events = [];
  }

  override updated(changed: Map<string, unknown>) {
    if (this.shown && (changed.has('shown') || changed.has('apps') || changed.has('tenant'))) {
      void this.#loadCards();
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
      const events = await backend().events.latest(tenant, ACTIVITY_COUNT);

      if (tenant === this.host?.tenant.id) {
        this.events = events;
      }
    } catch (error) {
      console.error('The activity could not be loaded.', error);
    }
  }

  /** The load whose answers count: a later one drops those of the one before. */
  #load = 0;

  /** The cards of the tenant's apps, the highest priority first, each then with its content. */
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

    const keyOf = ({ app, card }: ShownCard) => `${app.id}/${card.id}`;
    const before = new Map(this.cards.map((card) => [keyOf(card), card]));

    // What a card showed stays until its new content is there: no flicker when the user comes back.
    this.cards = found
      .flat()
      .sort((a, b) => (b.card.priority ?? 0) - (a.card.priority ?? 0) || a.app.name.localeCompare(b.app.name))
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

    const now = new Date();
    const hour = now.getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const date = now.toLocaleDateString(currentLocale(), { weekday: 'long', month: 'long', day: 'numeric' });
    const firstName = this.name.split(/[\s@]/)[0] ?? '';
    const iconOf = (name: string) => this.apps.find((app) => app.name === name)?.icon || settingsIcons.apps;

    const hero = html`
      <section class="hero">
        <div>
          <div class="date">${date}</div>
          <ui-heading level="1">${greeting}${firstName ? `, ${firstName}` : ''}</ui-heading>
          <div class="where">
            <span>${tenant.name}</span>
            <ui-badge appearance="tinted" tone="info">
              ${this.apps.length === 1 ? '1 app' : `${this.apps.length} apps`}
            </ui-badge>
            ${tenant.role === 'admin' ? html`<ui-badge appearance="outlined">Administrator</ui-badge>` : nothing}
          </div>
        </div>
      </section>
    `;

    // The apps with cards, in the navigation's order, each a view of the rail between the shell's own.
    const withCards = this.apps.filter((app) => this.cards.some((card) => card.app.id === app.id));

    const modules = [
      { id: 'overview', label: 'Overview', icon: settingsIcons.start },
      ...withCards.map((app) => ({ id: APP_VIEW + app.id, label: app.name, icon: app.icon || settingsIcons.apps })),
      { id: 'activity', label: 'Activity', icon: settingsIcons.activity },
      { id: 'workspace', label: 'Workspace', icon: settingsIcons.workspaces },
    ];

    // The view of an app that has no cards any more (uninstalled meanwhile) is the overview.
    const view = modules.some(({ id }) => id === this.view) ? this.view : 'overview';
    const shownApp = withCards.find((app) => APP_VIEW + app.id === view);

    return html`
      <ui-app-frame
        nav="rail"
        heading="Dashboard"
        hide-breadcrumb
        active=${view}
        .modules=${modules.map((module) => ({ ...module, href: `#${module.id}` }))}
        @navigate=${this.#navigate}
      >
        <div class="scroller">
          <div class="page">
            ${
      shownApp
        ? this.#appCards(tenant, shownApp)
        : view === 'overview'
        ? html`${hero}${this.#overview(tenant, iconOf)}`
        : view === 'activity'
        ? html`<ui-heading level="1">Activity</ui-heading>${this.#activity()}`
        : html`<ui-heading level="1">Workspace</ui-heading>${this.#workspace(tenant)}`
    }
          </div>
        </div>
      </ui-app-frame>
    `;
  }

  /** A view of the rail was chosen; the frame's "Home" is the overview. */
  #navigate(event: CustomEvent<{ href: string }>) {
    event.preventDefault();
    this.view = event.detail.href.slice(1) || 'overview';
  }

  #meters(gauges: readonly Gauge[]) {
    return gauges.map(
      ({ label, value, max, text, tone }) =>
        html`<ui-meter label=${label} value=${value} max=${max} value-text=${text} tone=${tone ?? 'info'}></ui-meter>`,
    );
  }

  /** All cards of an app, below its name and the way to it. */
  #appCards(tenant: Tenant, app: AppRecord) {
    return html`
      <ui-page-header heading=${app.name} subheading=${app.description}>
        <ui-button slot="actions" type="button" @click=${() => this.#open(`${tenant.slug}/${app.id}`)}>
          Open ${app.name}
        </ui-button>
      </ui-page-header>
      <div class="cards">
        ${this.cards.filter((card) => card.app.id === app.id).map((card) => this.#card(tenant, card))}
      </div>
    `;
  }

  /** Where the user was last, and of each app its first card: the rest is on the app's own view. */
  #overview(tenant: Tenant, iconOf: (name: string) => string) {
    // The cards are in their order already: an app's first one is its highest.
    const top = this.cards.filter((card, index, cards) => cards.findIndex(({ app }) => app === card.app) === index);

    return html`
      <div class="panel">
        <section>
          <h2 class="caption">Continue where you left off</h2>
          <div class="continue">
            ${
      continueSamples.map(
        ({ app, label, time }) =>
          html`
                <button class="chip" type="button">
                  <span class="tile"><span class="icon" style=${`mask-image: ${iconOf(app)}`}></span></span>
                  <span class="two-lines">
                    <span class="strong">${label}</span>
                    <span class="small">${app} · ${time}</span>
                  </span>
                  <span class="icon arrow" style=${`mask-image: ${settingsIcons.forward}`}></span>
                </button>
              `,
      )
    }
          </div>
        </section>

        ${
      top.length > 0
        ? html`
            <section>
              <h2 class="caption">From your apps</h2>
              <div class="cards">${top.map((card) => this.#card(tenant, card))}</div>
            </section>
          `
        : html`<ui-text>${this.apps.length === 0 ? 'No apps yet.' : ''}</ui-text>`
    }
      </div>
    `;
  }

  /** An app's card in the shell's frame: the app's icon, the card's title, the way to the app, the content. */
  #card(tenant: Tenant, { app, card, content, error }: ShownCard) {
    return html`
      <article class="card" data-size=${card.size ?? 'small'}>
        <header>
          <span class="tile"><span class="icon" style=${`mask-image: ${app.icon || settingsIcons.apps}`}></span></span>
          <span class="two-lines">
            <span class="strong">${card.title}</span>
            <span class="small">${app.name}</span>
          </span>
          <ui-button
            type="button"
            variant="subtle"
            aria-label=${`Open ${app.name}`}
            @click=${() => this.#open(`${tenant.slug}/${app.id}`)}
          >
            <span class="icon" style=${`mask-image: ${settingsIcons.forward}`}></span>
          </ui-button>
        </header>
        ${
      error !== undefined
        ? html`<div class="card-body small failed">${error}</div>`
        : content === undefined
        ? html`<div class="card-body small">Loading…</div>`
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
            ${this.#meters(content.items.map((item) => ({ ...item, text: item.text ?? '' })))}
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
                      <div class="small">${label}</div>
                    </div>
                  `,
          )
        }
            </div>
          </div>
        `;

      case 'list':
        return content.items.length === 0
          ? html`<div class="card-body small">${content.empty ?? 'Nothing yet.'}</div>`
          : html`
            <ul class="recent card-body flush">
              ${
            content.items.map(
              ({ label, detail, time }) =>
                html`
                    <li>
                      <span class="two-lines">
                        <span class="strong">${label}</span>
                        ${detail ? html`<span class="small">${detail}</span>` : nothing}
                      </span>
                      ${time ? html`<span class="small time">${time}</span>` : nothing}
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

  /** What happened in the workspace, the latest first. */
  #activity() {
    if (this.events.length === 0) {
      return html`<ui-text>Nothing happened yet.</ui-text>`;
    }

    const appOf = (id: string) => this.apps.find((app) => app.id === id);

    return html`
      <ul class="activity">
        ${
      this.events.map(
        ({ app, actor, text, time }) =>
          html`
            <li>
              <span class="tile chip-tile">
                <span class="icon" style=${`mask-image: ${appOf(app)?.icon || settingsIcons.apps}`}></span>
              </span>
              <span class="two-lines">
                <span><span class="strong">${actor?.name || 'Somebody'}</span> ${text}</span>
                <span class="small">${appOf(app)?.name ?? app} · ${agoText(time, currentLocale())}</span>
              </span>
            </li>
          `,
      )
    }
      </ul>
    `;
  }

  /** What the workspace uses of what it has, and for an administrator its numbers. */
  #workspace(tenant: Tenant) {
    const usage = html`
      <div class="halves">
        <section>
          <h2 class="caption">Usage</h2>
          <div class="box">${this.#meters(usageSamples)}</div>
        </section>

        <section>
          <h2 class="caption">Storage by app</h2>
          <div class="box">${this.#meters(storageSamples)}</div>
        </section>
      </div>
    `;

    if (tenant.role !== 'admin') {
      return usage;
    }

    return html`
      <ui-tabs value="usage" label="Workspace">
        <ui-tab value="usage">Usage</ui-tab>
        <ui-tab value="administration">Administration</ui-tab>

        <ui-tab-panel value="usage">${usage}</ui-tab-panel>
        <ui-tab-panel value="administration">
          <div class="admin">
            ${
      adminSamples.map(
        ({ value, label }) =>
          html`
                <div>
                  <div class="number">${value}</div>
                  <div class="small">${label}</div>
                </div>
              `,
      )
    }
            <ui-button type="button" @click=${() => this.#open(`${tenant.slug}/desk/admin`)}>
              Open administration
            </ui-button>
          </div>
        </ui-tab-panel>
      </ui-tabs>
    `;
  }

  #open(path: string) {
    this.dispatchEvent(new CustomEvent('desk-open', { detail: path }));
  }
}

customElements.define('desk-home-page', DeskHomePage);
