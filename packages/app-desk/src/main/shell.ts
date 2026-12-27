import { css, html, LitElement, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import type {
  CockpitCloseDetail,
  CockpitPage,
  MenuEntry,
  MenuItem,
  NavTreeItem,
  NavTreeNavigateDetail,
  QuickSearchElement,
  QuickSearchItem,
  QuickSearchSelectDetail,
  TopBarAction,
} from 'picoui';
import 'picoui/button';
import 'picoui/cockpit';
// Lit templates as the icons of menu items.
import 'picoui/lit';
import 'picoui/quick-search';
import 'picoui/status-view';

import './admin-page.js';
import type { DeskAppView } from './app-view.js';
import './app-view.js';

import { APP_SUBTITLE, APP_TITLE } from './app-title.js';
import type { AppRecord, FileOpener, ShellHost } from './apps.js';
import { loadAppModule, messageOf, registerShellApps } from './apps.js';
import { backend } from './backend.js';
import { pathOf, urlOf } from './base.js';
import type { EventNotification } from './events.js';
import { agoText, closeEventHub, onNotification } from './events.js';
import type { ShellAction } from './home-page.js';
import { onPathChange, openPath } from './routes.js';
import './home-page.js';
import { appIdOf, navigationItems } from './navigation.js';
import type { Session } from './ports.js';
import type { Profile } from './profiles.js';
import './settings-page.js';
import {
  applyWorkspace,
  currentLanguage,
  currentLocale,
  currentSettings,
  currentTimeZone,
  lastPath,
  loadSettings,
  saveLastPath,
} from './settings.js';
import { settingsIcons } from './settings-icons.js';
import type { InstanceSettings, Tenant } from './tenants.js';
import './workspaces-page.js';

/** The instance's own page, outside any tenant. */

/** The user's settings: outside any tenant, and with the same path after a tenant, which keeps its navigation. */
const SETTINGS_PAGE = 'desk/settings';

/** A tenant's own pages of the shell: their paths after the tenant, and their ids as the cockpit's active item. */
const ADMIN_PAGE = 'desk/admin';

/** Where the cockpit is in its narrow layout (it is as wide as the window): the search is an icon there. */
const NARROW = '(width < 720px)';

/** No moving and fading for a user who asked for less of it. */
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** The page's part that is an app frame's rail, see `app-desk.css`. */
const RAIL_PART = 'desk-rail';

/** The element whose shadow root an element is in; `null`: it is in none. */
function hostOf(element: Element | null): Element | null {
  const root = element?.getRootNode();

  return root instanceof ShadowRoot ? root.host : null;
}

/** The first element with a part of that name in an element, its content and the shadow roots in them. */
function partIn(element: Element, part: string): HTMLElement | null {
  const roots: ParentNode[] = [element];

  for (const root of roots) {
    const found = root.querySelector<HTMLElement>(`[part~="${part}"]`);

    if (found) {
      return found;
    }

    if (root instanceof Element && root.shadowRoot) {
      roots.push(root.shadowRoot);
    }

    for (const each of root.querySelectorAll('*')) {
      if (each.shadowRoot) {
        roots.push(each.shadowRoot);
      }
    }
  }

  return null;
}

/** How many notifications the bell lists. */
const NOTIFICATION_COUNT = 8;

/**
 * The shell of the signed-in user: the cockpit, and in it the user's tenants, or one tenant's start page, apps and
 * pages. The URL's path says which: its first segment is the tenant, the second the app.
 */
class DeskShell extends LitElement {
  static override properties = {
    session: { attribute: false },
    tenants: { state: true },
    apps: { state: true },
    groups: { state: true },
    pinned: { state: true },
    operator: { state: true },
    instance: { state: true },
    actions: { state: true },
    profile: { state: true },
    path: { state: true },
    open: { state: true },
    shown: { state: true },
    notifications: { state: true },
    narrow: { state: true },
    error: { state: true },
  };

  static override styles = css`
    :host,
    ui-cockpit {
      display: block;
      height: 100%;
    }

    /*
     * What the user opened in the tenant, each in a box as high as the content; one shows. The shown one (and
     * the start page while it shows) is the part \`content\`, which the page's stylesheet names for the view
     * transition: a name given in a shadow tree does not count there.
     */
    .task {
      height: 100%;
    }

    .task[hidden] {
      display: none;
    }

    /* The search in the top bar: a button that looks like a field. */
    .search-box {
      margin-inline-end: 0.5rem;
    }

    .search-box::part(button) {
      border-color: transparent;
      background: color-mix(in srgb, currentcolor 8%, transparent);
      font-weight: normal;
    }

    .search-box::part(button):hover {
      background: color-mix(in srgb, currentcolor 14%, transparent);
    }

    .search-icon {
      width: 1rem;
      height: 1rem;
      background: currentColor;
      mask: center / contain no-repeat;
    }

    /* A notification's icon in the bell's menu: its app's, in the accent. */
    .notification-icon {
      display: block;
      width: 1em;
      height: 1em;
      background: var(--ui-color-accent, currentcolor);
      mask: center / contain no-repeat;
    }

    .search-keys {
      margin-inline-start: 0.5rem;
      font: inherit;
      font-size: 0.75rem;
      opacity: 0.7;
    }
  `;

  declare session: Session | null;
  /** The user's tenants; `null` until they are loaded. */
  declare tenants: readonly Tenant[] | null;
  /** The apps the current tenant has installed. */
  declare apps: readonly AppRecord[];
  /** The user's groups in the current tenant. */
  declare groups: ShellHost['groups'];
  /** The apps the user pinned in the current tenant: the first entries of their bar. */
  declare pinned: readonly string[];
  /** What was addressed to the user in the current tenant, the newest first: the bell's. */
  declare notifications: readonly EventNotification[];
  declare operator: boolean;
  /** How the instance is run. */
  declare instance: InstanceSettings;
  /** What the user may start in the tenant's apps: on the start page and in the search. */
  declare actions: readonly ShellAction[];
  /** The user's profile; empty until it is loaded. */
  declare profile: Profile;
  /** The URL's path without the slashes at its ends. */
  declare path: string;
  /** What the user opened in the current tenant, as the taskbar shows it: the ids of apps and of the shell's pages. */
  declare open: readonly string[];
  /**
   * What shows in the current tenant: an app's id, a page of the shell's, `''` for the start page. It follows the
   * URL, but an app that is not started yet takes its place only once it is.
   */
  declare shown: string;
  /** Whether the window is narrow: the search is an icon of the bar then, not a box. */
  declare narrow: boolean;
  declare error: string;

  readonly #narrow = matchMedia(NARROW);

  readonly #followWidth = () => {
    this.narrow = this.#narrow.matches;
  };

  /** The tenant `apps` was loaded for. */
  #appsTenant = '';

  /** Where the user was last in a tenant since the page was loaded: where closing the list of the tenants leads. */
  #leftPath = '';

  /** Where the user was last in each opened task, with the URL's hash: where its entry and its task lead back to. */
  readonly #taskPaths = new Map<string, string>();

  /** The task a transition is on its way to. */
  #showing: string | undefined;

  /**
   * Whether the apps and pages the user opened stay alive beside the shown one, listed in the taskbar: the user's
   * own choice, else the tenant's.
   */
  get #keepsOpen(): boolean {
    const own = currentSettings().keep_apps_open;

    return own === 'workspace' ? (this.#place.tenant?.keep_apps_open ?? true) : own === 'on';
  }

  #endPaths: (() => void) | undefined;

  /** The shown tenant's apps that open files (an app's `host.fileHandlers`): of those the user may use. */
  readonly #fileHandlers = (): FileOpener[] => {
    const slug = this.#place.tenant?.slug ?? '';

    return this.apps.flatMap(({ id, icon, fileHandlers }) =>
      fileHandlers.map(({ extensions, label }) => ({
        app: id,
        label,
        icon,
        opens: (name: string) => extensions.includes(name.slice(name.lastIndexOf('.') + 1).toLowerCase()),
        open: (fileId: string) => openPath(`${slug}/${id}/file/${encodeURIComponent(fileId)}`),
      }))
    );
  };

  readonly #followUrl = () => {
    const path = pathOf();
    const [only] = this.tenants ?? [];

    // An instance with one tenant has no list of them: `/` is the tenant.
    if (path === '' && this.#single && only) {
      history.replaceState(null, '', urlOf(only.slug));
      this.path = only.slug;
    } else {
      this.path = path;
    }
  };

  /** The instance is one organization: nothing in the shell is about several tenants. */
  get #single(): boolean {
    return this.instance.workspaces === 'one';
  }

  /** Whether the user may create a tenant: the first one only, where the instance has one. */
  get #mayCreate(): boolean {
    return this.#single
      ? this.operator && this.tenants?.length === 0
      : this.operator || this.instance.selfService;
  }

  constructor() {
    super();

    this.session = null;
    this.tenants = null;
    this.apps = [];
    this.groups = [];
    this.pinned = [];
    this.operator = false;
    this.instance = { workspaces: 'many', apps: 'catalog', selfService: false };
    this.actions = [];
    this.profile = { name: '', picture: '' };
    this.path = '';
    this.open = [];
    this.shown = '';
    this.notifications = [];
    this.narrow = this.#narrow.matches;
    this.error = '';
    this.#followUrl();
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#endPaths = onPathChange(this.#followUrl);
    this.#narrow.addEventListener('change', this.#followWidth);
    void this.#start();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#endPaths?.();
    this.#endPaths = undefined;
    this.#narrow.removeEventListener('change', this.#followWidth);
    this.#endNotifications?.();
    this.#endNotifications = undefined;
    closeEventHub();
  }

  /** The tenant of the URL, and the path after it. */
  get #place(): { tenant: Tenant | undefined; rest: string } {
    const [slug = '', ...rest] = this.path.split('/');

    return { tenant: this.tenants?.find((tenant) => tenant.slug === slug), rest: rest.join('/') };
  }

  /**
   * What is shown in the tenant, as the cockpit's active item: a page of the shell's (two segments), else the
   * app, whose id is the first one.
   */
  get #active(): string {
    const { rest } = this.#place;

    return [ADMIN_PAGE, SETTINGS_PAGE].find((page) => isIn(rest, page)) ?? rest.split('/')[0] ?? '';
  }

  override updated(changed: Map<string, unknown>) {
    const { tenant, rest } = this.#place;

    // Where the user is in a tenant, for a start "where you were last"; not the settings themselves.
    if ((changed.has('path') || changed.has('tenants')) && tenant && !isIn(rest, SETTINGS_PAGE)) {
      void saveLastPath(this.session?.user.id ?? '', this.path);
    }

    if (!this.#keysShown && this.#search) {
      this.#keysShown = true;
      this.requestUpdate();
    }

    // The start page shows what the apps offer to start.
    if (tenant && this.shown === '') {
      this.#needActions();
    }
  }

  override willUpdate() {
    const tenant = this.#place.tenant?.id ?? '';

    if (this.#place.tenant) {
      this.#leftPath = this.path;
    }

    // The shown tenant's language, formats and time zone, for a user who chose none of their own.
    applyWorkspace(this.#place.tenant ?? null);

    if (tenant !== this.#appsTenant) {
      this.#appsTenant = tenant;
      this.apps = [];
      this.actions = [];
      this.groups = [];
      this.pinned = [];
      this.open = [];
      this.shown = '';
      this.#taskPaths.clear();
      this.notifications = [];
      void this.#loadApps();
      this.#followNotifications(tenant);
    }

    // What the user goes to is open from then on: an app, or a page of the shell's.
    const task = this.#active;

    if (tenant !== '' && task !== '') {
      if (!this.open.includes(task)) {
        this.open = [...this.open, task];
      }

      this.#taskPaths.set(task, `${this.path}${location.hash}`);
    }

    const next = tenant === '' ? '' : task;

    if (next !== this.shown) {
      this.#show(next);
    }
  }

  /**
   * Makes the column or rail of the app frame in the content shown (picoui's part `side`) a part of the page,
   * `desk-rail`, which `app-desk.css` names for the view transition: a name counts only from the page's own
   * styles, not from inside a shadow root. So every host between the frame and the page passes the part on.
   */
  #exportRail() {
    const content = this.renderRoot?.querySelector('[part~="content"]');
    const rail = content ? partIn(content, 'side') : null;
    let exported = `side:${RAIL_PART}`;

    for (let host = hostOf(rail); host && hostOf(host); host = hostOf(host)) {
      const entries = (host.getAttribute('exportparts') ?? '').split(',').map((entry) => entry.trim());

      if (!entries.includes(exported)) {
        host.setAttribute('exportparts', [...entries.filter((entry) => entry !== ''), exported].join(', '));
      }

      exported = RAIL_PART;
    }
  }

  /**
   * Shows what the URL names. An app that is not started yet is rendered beside the shown page, hidden, and takes
   * its place when its view says so (`desk-ready`): the user never looks at an empty page.
   */
  #show(task: string) {
    const isApp = this.apps.some(({ id }) => id === task);
    const view = [...(this.renderRoot?.querySelectorAll<HTMLElement>('.task') ?? [])]
      .find((box) => box.dataset['task'] === task)
      ?.querySelector<DeskAppView>('desk-app-view');

    if (isApp && view?.ready !== true) {
      return;
    }

    if (this.#showing === task) {
      return;
    }

    this.#showing = task;

    const swap = async () => {
      this.#showing = undefined;
      this.shown = task;
      await this.updateComplete;
      this.#exportRail();
    };

    // A short cross-fade of the page before and the new one, by the browser's view transition. The rail of the
    // frame shown, and then of the next one, are a part of it of their own, which does not fade.
    if (this.hasUpdated && 'startViewTransition' in document && !matchMedia(REDUCED_MOTION).matches) {
      this.#exportRail();
      document.startViewTransition(swap);
    } else {
      this.shown = task;
      this.#showing = undefined;
    }
  }

  override render() {
    const user = this.session?.user;

    if (!user || !this.tenants) {
      return this.error
        ? html`<ui-status-view layout="screen" kind="error" message=${this.error}></ui-status-view>`
        : html``;
    }

    const { email } = user;
    const name = this.profile.name || email;
    const { picture } = this.profile;
    const { tenant } = this.#place;

    const items: NavTreeItem[] = tenant
      ? navigationItems(tenant.slug, this.apps, tenant.navigation, this.pinned, this.#togglePin)
      : [];

    const active = this.#active;
    const keeps = this.#keepsOpen;
    // What the cockpit and the start page take as shown: the page before, while an app is starting.
    const shown = tenant ? this.shown : '';

    const { apps } = backend();

    const host: ShellHost | undefined = tenant && {
      backend: apps,
      // For the apps without ports of their own, which run only on Supabase.
      user: { id: user.id, name, email, picture },
      tenant,
      groups: this.groups,
      language: currentLanguage(),
      locale: currentLocale(),
      timeZone: currentTimeZone(),
      fileHandlers: this.#fileHandlers,
      // A task to close only where the taskbar has them.
      ...(keeps ? { close: this.#closeShown } : {}),
    };

    return html`
      <ui-cockpit
        headline=${tenant?.headline || APP_TITLE}
        subheadline=${tenant ? tenant.subheadline || tenant.name : APP_SUBTITLE}
        ?start-page=${tenant !== undefined}
        start-href=${`/${tenant?.slug ?? ''}`}
        start-label="Dashboard"
        start-icon=${settingsIcons.dashboard}
        active=${shown}
        .items=${items}
        .user=${{ name, detail: name === email ? undefined : email }}
        .userMenu=${this.#userMenu(tenant)}
        .actions=${this.#actions(tenant)}
        .pages=${this.#pages(tenant)}
        .open=${keeps ? this.open : noTasks}
        @navigate=${this.#navigate}
        @close=${this.#close}
      >
        ${this.narrow ? '' : this.#searchBox()}
        <ui-quick-search
          slot=${this.narrow ? nothing : 'end'}
          .items=${this.#searchItems(tenant, items)}
          @toggle=${() => this.#needActions()}
          @select=${this.#found}
        ></ui-quick-search>
        ${
      tenant
        ? html`
              <desk-home-page
                slot="start-page"
                .name=${this.profile.name}
                .tenant=${tenant}
                .apps=${this.apps}
                .order=${[...new Set(items.map(({ id }) => appIdOf(id)))]}
                .actions=${this.actions}
                .fixedApps=${this.instance.apps === 'bundle'}
                .notifications=${this.notifications}
                .host=${host}
                .shown=${shown === ''}
                part=${shown === '' ? 'content' : ''}
                @desk-open=${(event: CustomEvent<string>) => this.#open(event.detail)}
                @desk-read=${(event: CustomEvent<readonly string[]>) => this.#read(event.detail)}
              ></desk-home-page>
            `
        : ''
    }
        ${
      tenant
        ? this.#tenantContent(tenant, active, host!, keeps)
        : this.#content()
    }
      </ui-cockpit>
    `;
  }

  get #search(): QuickSearchElement | null {
    return this.renderRoot.querySelector('ui-quick-search');
  }

  readonly #showSearch = () => {
    const search = this.#search;

    if (search) {
      search.open = true;
    }
  };

  /** The search's box in the top bar: a button that looks like a field, with the key that opens it too. */
  #searchBox() {
    return html`
      <ui-button slot="end" class="search-box" type="button" aria-label="Search" @click=${this.#showSearch}>
        <span class="search-icon" style="mask-image: ${settingsIcons.search}"></span>
        <span>Search</span>
        <kbd class="search-keys">${this.#search?.shortcutLabel ?? ''}</kbd>
      </ui-button>
    `;
  }

  /**
   * What the search finds: the tenant's apps, what the user may start in them, the shell's pages the user may open,
   * the user's other tenants.
   */
  #searchItems(tenant: Tenant | undefined, apps: readonly NavTreeItem[]): QuickSearchItem[] {
    const base = tenant ? `/${tenant.slug}` : '';
    const settings = `${base}/${SETTINGS_PAGE}`;
    const group = 'Settings';

    return [
      // Each app once, without its place in the bar.
      ...apps
        .filter(({ id }) => id === appIdOf(id))
        .map(({ folder: _, action: __, ...app }) => ({ ...app, group: 'Apps' })),
      ...this.actions.map(({ app, action }) => ({
        id: `action:${app.id}/${action.id}`,
        label: action.label,
        description: app.name,
        icon: action.icon || app.icon || settingsIcons.apps,
        href: `${base}/${app.id}/${action.path}`,
        group: 'Actions',
      })),
      { id: 'profile', label: 'Profile', icon: settingsIcons.personal, href: `${settings}/account/profile`, group },
      { id: SETTINGS_PAGE, label: 'Personal settings', icon: settingsIcons.personal, href: settings, group },
      ...(tenant?.role === 'admin'
        ? [{ id: ADMIN_PAGE, label: 'Administration', icon: settingsIcons.admin, href: `${base}/${ADMIN_PAGE}`, group }]
        : []),
      ...(this.tenants ?? [])
        .filter((other) => other !== tenant)
        .map((other) => ({
          id: `workspace:${other.id}`,
          label: other.name,
          icon: settingsIcons.workspaces,
          href: `/${other.slug}`,
          group: 'Workspaces',
        })),
    ];
  }

  #found(event: CustomEvent<QuickSearchSelectDetail>) {
    event.preventDefault();

    if (event.detail.href !== undefined) {
      this.#open(event.detail.href.replace(/^\/+/, ''));
    }
  }

  /** Whether the box was rendered with the search there: it shows the search's key, which only the search knows. */
  #keysShown = false;

  /** What shows outside a tenant. */
  #content() {
    if (this.path === '') {
      return html`
        <desk-workspaces-page
          .tenants=${this.tenants ?? []}
          .creatable=${this.#mayCreate}
          .single=${this.#single}
          .returnPath=${this.#returnPath}
          @desk-change=${this.#loadTenants}
          @desk-open=${(event: CustomEvent<string>) => this.#open(event.detail)}
        ></desk-workspaces-page>
      `;
    }

    if (isIn(this.path, SETTINGS_PAGE)) {
      return this.#settingsPage();
    }

    return html`
      <ui-status-view
        kind="not-found"
        message=${this.#single ? 'There is no such page.' : 'There is no such workspace, or you are no member of it.'}
        action-label=${this.#single ? 'To the start' : 'Your workspaces'}
        @action=${() => this.#open('')}
      ></ui-status-view>
    `;
  }

  /**
   * What the user opened in the tenant, a box each, of which the shown one shows: all of them where they stay
   * alive, else the shown one and, while it starts, the one the URL names.
   */
  #tenantContent(tenant: Tenant, active: string, host: ShellHost, keeps: boolean) {
    if (this.error) {
      return html`
        <ui-status-view kind="error" heading="The apps could not be loaded" message=${this.error}></ui-status-view>
      `;
    }

    const tasks = [...new Set(keeps ? [...this.open, this.shown, active] : [this.shown, active])].filter(
      (task) => task !== '',
    );

    return repeat(
      tasks,
      // A box per tenant and task: another tenant's app of the same id starts anew.
      (task) => `${tenant.id}/${task}`,
      (task) =>
        html`
          <div
            class="task"
            data-task=${task}
            part=${task === this.shown ? 'content' : ''}
            ?hidden=${task !== this.shown}
            @desk-ready=${this.#taskReady}
          >
            ${this.#task(tenant, task, host)}
          </div>
        `,
    );
  }

  /** An app's view has its element: it may take the shown page's place. */
  readonly #taskReady = () => {
    if (this.#active !== this.shown) {
      this.requestUpdate();
    }
  };

  /** A task's content: a page of the shell's, or an app. */
  #task(tenant: Tenant, task: string, host: ShellHost) {
    // Where the user was in it last: a task that is not shown keeps its own path, not the shown one's.
    const path = (this.#taskPaths.get(task) ?? `${tenant.slug}/${task}`).split('#')[0] ?? '';

    if (task === ADMIN_PAGE && tenant.role === 'admin') {
      const base = `${tenant.slug}/${ADMIN_PAGE}`;

      return html`
        <desk-admin-page
          exportparts="desk-sidebar"
          .host=${host}
          .apps=${this.apps}
          .instance=${this.instance}
          .basePath=${base}
          .path=${path.slice(base.length + 1)}
          @desk-change=${this.#adminChanged}
          @desk-close=${this.#closeShown}
          @desk-open=${(event: CustomEvent<string>) => this.#open(event.detail)}
        ></desk-admin-page>
      `;
    }

    if (task === SETTINGS_PAGE) {
      return this.#settingsPage(path, host.close !== undefined);
    }

    const app = this.apps.find(({ id }) => id === task);

    return app
      ? html`<desk-app-view .host=${host} .app=${app} .base=${`${tenant.slug}/${app.id}`}></desk-app-view>`
      : html`<ui-status-view kind="not-found"></ui-status-view>`;
  }

  /** A change there shows in the shell: the user's name, and the locale of an app's host. */
  #settingsPage(path = this.path, closable = false) {
    // The settings' own path, with the tenant before it or without one, and what follows it.
    const at = path.indexOf(SETTINGS_PAGE) + SETTINGS_PAGE.length;

    return html`
      <desk-settings-page
        exportparts="desk-sidebar"
        .userId=${this.session?.user.id ?? ''}
        .profile=${this.profile}
        .tenants=${this.tenants ?? []}
        .single=${this.#single}
        .email=${this.session?.user.email ?? ''}
        .basePath=${path.slice(0, at)}
        .path=${path.slice(at + 1)}
        .closable=${closable}
        @desk-change=${() => this.#refresh()}
        @desk-close=${this.#closeShown}
        @desk-open=${(event: CustomEvent<string>) => this.#open(event.detail)}
      ></desk-settings-page>
    `;
  }

  #userMenu(tenant: Tenant | undefined): MenuEntry[] {
    const settings = tenant ? `${tenant.slug}/${SETTINGS_PAGE}` : SETTINGS_PAGE;

    return [
      {
        items: [
          { label: 'Personal settings', icon: settingsIcons.personal, onSelect: () => this.#open(settings) },
          ...(this.#single
            ? []
            : [{ label: 'Workspaces', icon: settingsIcons.workspaces, onSelect: () => this.#open('') }]),
        ],
      },
      { items: [{ label: 'Sign out', icon: settingsIcons.signOut, onSelect: () => void backend().auth.signOut() }] },
    ];
  }

  /** The shell's pages in a tenant: no items of the navigation, but tasks of the taskbar once opened. */
  #pages(tenant: Tenant | undefined): CockpitPage[] {
    const base = `/${tenant?.slug ?? ''}`;

    return [
      { id: ADMIN_PAGE, label: 'Administration', href: `${base}/${ADMIN_PAGE}`, icon: settingsIcons.admin },
      { id: SETTINGS_PAGE, label: 'Personal settings', href: `${base}/${SETTINGS_PAGE}`, icon: settingsIcons.personal },
    ];
  }

  /** The top bar's actions: the search in a narrow window, the bell, and for an administrator "Administration". */
  #actions(tenant: Tenant | undefined): TopBarAction[] {
    const search: TopBarAction[] = this.narrow
      ? [{ id: 'search', label: 'Search', icon: settingsIcons.search, onSelect: this.#showSearch, pinned: true }]
      : [];

    const administration: TopBarAction[] = tenant?.role === 'admin'
      ? [{
        id: 'administration',
        label: 'Administration',
        icon: settingsIcons.settings,
        onSelect: () => this.#open(`${tenant.slug}/${ADMIN_PAGE}`),
        pinned: true,
      }]
      : [];

    return [...search, ...(tenant ? [this.#bell(tenant)] : []), ...administration];
  }

  async #start() {
    try {
      [this.operator, this.instance] = await Promise.all([
        backend().tenants.isOperator(),
        backend().tenants.instance(),
        loadSettings(),
        this.#loadProfile(),
      ]);

      // An operator's start gives the catalog the apps App Desk ships with: beside the start, which it does not
      // hold up. With fixed apps a new one is installed in every tenant, so the tenant's apps are read again.
      if (this.operator) {
        void registerShellApps(backend().catalog).then((added) => {
          if (added) {
            void this.#loadApps();
          }
        });
      }

      await this.#loadTenants();

      const start = this.path === '' ? this.#startPath() : '';

      if (start) {
        history.replaceState(null, '', urlOf(start));
        this.#followUrl();
      }
    } catch (error) {
      this.error = messageOf(error);
    }
  }

  /** What `/` opens after the sign-in, by the user's setting; `''`: the user's tenants. */
  #startPath(): string {
    const tenants = this.tenants ?? [];
    const { start, default_tenant } = currentSettings();
    const isOwn = (path: string) => tenants.some(({ slug }) => slug === path.split('/')[0]);

    if (start === 'last' && isOwn(lastPath())) {
      return lastPath();
    }

    if (start === 'default' && !this.#single) {
      const tenant = tenants.find(({ id }) => id === default_tenant);

      if (tenant) {
        return tenant.slug;
      }
    }

    // With one tenant there is nothing to choose.
    return tenants.length === 1 ? (tenants[0]?.slug ?? '') : '';
  }

  async #loadProfile() {
    this.profile = await backend().profiles.load(this.session?.user.id ?? '');
  }

  /** After a change of the settings: what the shell shows of them, and an app's host. */
  async #refresh() {
    try {
      await Promise.all([this.#loadProfile(), this.#loadTenants()]);
    } catch (error) {
      this.error = messageOf(error);
    }

    this.requestUpdate();
  }

  /** The function that ends listening for what is addressed to the user. */
  #endNotifications: (() => void) | undefined;

  /** The bell follows the tenant: its notifications now, and each new one as it comes. */
  #followNotifications(tenant: string) {
    const userId = this.session?.user.id ?? '';

    this.#endNotifications?.();
    this.#endNotifications = undefined;

    if (tenant === '' || userId === '') {
      closeEventHub();

      return;
    }

    const load = () => {
      void backend().events.notifications(tenant, userId, NOTIFICATION_COUNT).then(
        (notifications) => {
          if (tenant === this.#appsTenant) {
            this.notifications = notifications;
          }
        },
        (error: unknown) => console.error('The notifications could not be loaded.', error),
      );
    };

    this.#endNotifications = onNotification(tenant, userId, load);
    load();
  }

  /** Marks notifications as read, in the bell at once. */
  #read(ids: readonly string[]) {
    this.notifications = this.notifications.map((notification) =>
      ids.includes(notification.event.id) ? { ...notification, read: true } : notification
    );

    void backend().events.markRead(this.session?.user.id ?? '', ids).catch((error: unknown) =>
      console.error('The notifications could not be marked as read.', error)
    );
  }

  /** The bell: what was addressed to the user, each leading to its app; with a dot while something is unread. */
  #bell(tenant: Tenant): TopBarAction {
    const unread = this.notifications.filter(({ read }) => !read);

    const items: MenuItem[] = this.notifications.map(({ event, read }) => {
      const app = this.apps.find(({ id }) => id === event.app);

      return {
        label: `${event.actor?.name || 'Somebody'} ${event.text}`,
        description: `${app?.name ?? event.app} · ${agoText(event.time, currentLocale())}`,
        icon: html`<span class="notification-icon" style="mask-image: ${app?.icon || settingsIcons.apps}"></span>`,
        ...(read ? {} : { detail: 'New' }),
        onSelect: () => {
          this.#read([event.id]);

          if (app) {
            this.#open(`${tenant.slug}/${app.id}`);
          }
        },
      };
    });

    return {
      id: 'notifications',
      label: unread.length > 0 ? `Notifications (${unread.length} new)` : 'Notifications',
      icon: unread.length > 0 ? settingsIcons.bellUnread : settingsIcons.bell,
      pinned: true,
      menu: [
        {
          label: 'Notifications',
          items: items.length > 0 ? items : [{ label: 'Nothing for you yet', disabled: true }],
        },
        {
          items: [
            {
              label: 'Mark all as read',
              disabled: unread.length === 0,
              onSelect: () => this.#read(unread.map(({ event }) => event.id)),
            },
          ],
        },
      ],
    };
  }

  async #loadTenants() {
    this.tenants = await backend().tenants.list(this.session?.user.id ?? '');
  }

  /** After a change in the administration: the tenant's name, its apps, the user's groups. */
  readonly #adminChanged = () => {
    void this.#loadApps();
    void this.#loadTenants().catch((error: unknown) => {
      this.error = messageOf(error);
    });
  };

  /** Pins an app in the user's bar, or takes it out of the pinned ones; the last pinned is the last of them. */
  readonly #togglePin = async (appId: string) => {
    const tenantId = this.#appsTenant;
    const before = this.pinned;

    this.pinned = before.includes(appId) ? before.filter((id) => id !== appId) : [...before, appId];

    try {
      await backend().navigation.savePins(tenantId, this.session?.user.id ?? '', this.pinned);
    } catch (error) {
      this.pinned = before;
      console.error(error);
    }
  };

  async #loadApps() {
    const tenant = this.#appsTenant;

    try {
      const userId = this.session?.user.id ?? '';

      const [apps, groups, pinned] = tenant
        ? await Promise.all([
          backend().tenants.apps(tenant),
          backend().groups.ofUser(tenant, userId),
          backend().navigation.pins(tenant, userId),
        ])
        : [[], [], []];

      // Another tenant was opened meanwhile.
      if (tenant === this.#appsTenant) {
        this.apps = apps;
        this.pinned = pinned;
        this.groups = groups;
        this.error = '';
      }
    } catch (error) {
      this.error = messageOf(error);
    }
  }

  /** The apps whose actions were asked for. */
  #actionsOf: readonly AppRecord[] | undefined;

  /**
   * Loads what the apps offer to start, once for the apps as they are: where it shows (the start page, the search),
   * not with every page, as it loads every app's module.
   */
  #needActions() {
    if (this.#actionsOf !== this.apps) {
      this.#actionsOf = this.apps;
      void this.#loadActions(this.#appsTenant, this.apps);
    }
  }

  /** What the apps offer to start, from their modules; an app whose module does not load offers nothing. */
  async #loadActions(tenant: string, apps: readonly AppRecord[]) {
    const found = await Promise.all(apps.map(async (app) => {
      try {
        return ((await loadAppModule(app.module)).actions ?? []).map((action) => ({ app, action }));
      } catch {
        return [];
      }
    }));

    if (tenant === this.#appsTenant && apps === this.apps) {
      this.actions = found.flat();
    }
  }

  #navigate(event: CustomEvent<NavTreeNavigateDetail>) {
    const { tenant } = this.#place;

    // Only the cockpit's own: an app inside may fire `navigate` too.
    if (tenant && event.target instanceof HTMLElement && event.target.localName === 'ui-cockpit') {
      event.preventDefault();

      const task = appIdOf(event.detail.id);

      // An opened one where the user left it.
      this.#open(task === '' ? tenant.slug : (this.#taskPaths.get(task) ?? `${tenant.slug}/${task}`));
    }
  }

  /** A task of the taskbar was closed; the shown one gives way to the one opened last, else to the start page. */
  #close(event: CustomEvent<CockpitCloseDetail>) {
    this.#closeTask(event.detail.id);
  }

  /** The close button of what is shown in the tenant (an app's frame, a page of the shell's): its task's. */
  readonly #closeShown = () => this.#closeTask(this.#active);

  #closeTask(id: string) {
    const { tenant } = this.#place;
    const open = this.open.filter((task) => task !== id);

    if (tenant && this.#active === id) {
      const next = open.at(-1);

      this.#open(next === undefined ? tenant.slug : (this.#taskPaths.get(next) ?? `${tenant.slug}/${next}`));
    }

    this.#taskPaths.delete(id);
    this.open = open;
  }

  /** The place the user left for the list of the tenants, while its tenant is still theirs; else `''`. */
  get #returnPath(): string {
    const [slug] = this.#leftPath.split('/');

    return this.tenants?.some((tenant) => tenant.slug === slug) ? this.#leftPath : '';
  }

  #open(path: string) {
    openPath(path);
  }
}

/** No tasks for the taskbar: the same list while there are none. */
const noTasks: readonly string[] = [];

/** Whether a path is a page or a page below it. */
function isIn(path: string, page: string): boolean {
  return path === page || path.startsWith(`${page}/`);
}

customElements.define('desk-shell', DeskShell);
