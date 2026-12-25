import type { Session } from '@supabase/supabase-js';
import { css, html, LitElement } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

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
import 'picoui/quick-search';
import 'picoui/status-view';

import './admin-page.js';
import './app-view.js';

import { APP_SUBTITLE, APP_TITLE } from './app-title.js';
import type { AppRecord, ShellHost } from './apps.js';
import { messageOf } from './apps.js';
import './catalog-page.js';
import type { EventNotification } from './events.js';
import { agoText, closeEventHub, loadNotifications, markRead, onNotification } from './events.js';
import './home-page.js';
import { appIdOf, loadPins, navigationItems, savePins } from './navigation.js';
import type { Profile } from './profiles.js';
import { loadProfile } from './profiles.js';
import './settings-page.js';
import { currentLocale, currentSettings, currentTimeZone, lastPath, loadSettings, saveLastPath } from './settings.js';
import { settingsIcons } from './settings-icons.js';
import { supabase } from './supabase.js';
import type { Tenant } from './tenants.js';
import { isOperator, isSelfService, loadMyGroups, loadTenantApps, loadTenants } from './tenants.js';
import './workspaces-page.js';

/** The instance's own page, outside any tenant. */
const CATALOG_PAGE = 'desk/catalog';

/** The user's settings: outside any tenant, and with the same path after a tenant, which keeps its navigation. */
const SETTINGS_PAGE = 'desk/settings';

/** A tenant's own pages of the shell: their paths after the tenant, and their ids as the cockpit's active item. */
const ADMIN_PAGE = 'desk/admin';

/** Where the cockpit is in its narrow layout (it is as wide as the window): the search is an icon there. */
const NARROW = '(width < 720px)';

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
    selfService: { state: true },
    profile: { state: true },
    path: { state: true },
    open: { state: true },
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

    /* The search in the top bar: a button that looks like a field. */
    .search-box {
      margin-inline-end: 0.5rem;
    }

    .search-box::part(button) {
      font-weight: normal;
    }

    .search-icon {
      width: 1rem;
      height: 1rem;
      background: currentColor;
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
  declare selfService: boolean;
  /** The user's profile; empty until it is loaded. */
  declare profile: Profile;
  /** The URL's path without the slashes at its ends. */
  declare path: string;
  /** What the user opened in the current tenant, as the taskbar shows it: the ids of apps and of the shell's pages. */
  declare open: readonly string[];
  /** Whether the window is narrow: the search is an icon of the bar then, not a box. */
  declare narrow: boolean;
  declare error: string;

  readonly #narrow = matchMedia(NARROW);

  readonly #followWidth = () => {
    this.narrow = this.#narrow.matches;
  };

  /** The tenant `apps` was loaded for. */
  #appsTenant = '';

  readonly #followUrl = () => {
    this.path = location.pathname.replace(/^\/+|\/+$/g, '');
  };

  constructor() {
    super();

    this.session = null;
    this.tenants = null;
    this.apps = [];
    this.groups = [];
    this.pinned = [];
    this.operator = false;
    this.selfService = false;
    this.profile = { name: '', picture: '' };
    this.path = '';
    this.open = [];
    this.notifications = [];
    this.narrow = this.#narrow.matches;
    this.error = '';
    this.#followUrl();
  }

  override connectedCallback() {
    super.connectedCallback();
    addEventListener('popstate', this.#followUrl);
    this.#narrow.addEventListener('change', this.#followWidth);
    void this.#start();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    removeEventListener('popstate', this.#followUrl);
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
  }

  override willUpdate() {
    const tenant = this.#place.tenant?.id ?? '';

    if (tenant !== this.#appsTenant) {
      this.#appsTenant = tenant;
      this.apps = [];
      this.groups = [];
      this.pinned = [];
      this.open = [];
      this.notifications = [];
      void this.#loadApps();
      this.#followNotifications(tenant);
    }

    // What the user goes to is open from then on: an app, or a page of the shell's.
    const task = this.#active;

    if (tenant !== '' && task !== '' && !this.open.includes(task)) {
      this.open = [...this.open, task];
    }
  }

  override render() {
    const user = this.session?.user;

    if (!user || !supabase || !this.tenants) {
      return this.error
        ? html`<ui-status-view layout="screen" kind="error" message=${this.error}></ui-status-view>`
        : html``;
    }

    const email = user.email ?? '';
    const name = this.profile.name || email;
    const { picture } = this.profile;
    const { tenant } = this.#place;

    const items: NavTreeItem[] = tenant
      ? navigationItems(tenant.slug, this.apps, tenant.navigation, this.pinned, this.#togglePin)
      : [];

    const active = this.#active;

    const host: ShellHost | undefined = tenant && {
      supabase,
      user: { id: user.id, name, email, picture },
      tenant,
      groups: this.groups,
      locale: currentLocale(),
      timeZone: currentTimeZone(),
      close: this.#closeShown,
    };

    return html`
      <ui-cockpit
        headline=${tenant?.headline || APP_TITLE}
        subheadline=${tenant ? tenant.subheadline || tenant.name : APP_SUBTITLE}
        ?start-page=${tenant !== undefined}
        start-href=${`/${tenant?.slug ?? ''}`}
        active=${tenant ? active : ''}
        .items=${items}
        .user=${{ name, detail: name === email ? undefined : email }}
        .userMenu=${this.#userMenu(tenant)}
        .actions=${this.#actions(tenant)}
        .pages=${this.#pages(tenant)}
        .open=${this.open}
        @navigate=${this.#navigate}
        @close=${this.#close}
      >
        ${this.narrow ? '' : this.#searchBox()}
        ${
      tenant
        ? html`
              <desk-home-page
                slot="start-page"
                .name=${this.profile.name}
                .tenant=${tenant}
                .apps=${this.apps}
                .host=${host}
                .shown=${active === ''}
                @desk-open=${(event: CustomEvent<string>) => this.#open(event.detail)}
              ></desk-home-page>
            `
        : ''
    }
        ${
      tenant
        ? this.#tenantContent(tenant, active, host!)
        : this.#content()
    }
      </ui-cockpit>
      <ui-quick-search .items=${this.#searchItems(tenant, items)} @select=${this.#found}></ui-quick-search>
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

  /** What the search finds: the tenant's apps, the shell's pages the user may open, the user's other tenants. */
  #searchItems(tenant: Tenant | undefined, apps: readonly NavTreeItem[]): QuickSearchItem[] {
    const base = tenant ? `/${tenant.slug}` : '';
    const settings = `${base}/${SETTINGS_PAGE}`;
    const group = 'Settings';

    return [
      // Each app once, without its place in the bar.
      ...apps
        .filter(({ id }) => id === appIdOf(id))
        .map(({ folder: _, action: __, ...app }) => ({ ...app, group: 'Apps' })),
      { id: 'profile', label: 'Profile', icon: settingsIcons.personal, href: `${settings}/account/profile`, group },
      { id: SETTINGS_PAGE, label: 'Personal settings', icon: settingsIcons.personal, href: settings, group },
      ...(tenant?.role === 'admin'
        ? [{ id: ADMIN_PAGE, label: 'Administration', icon: settingsIcons.admin, href: `${base}/${ADMIN_PAGE}`, group }]
        : []),
      ...(this.operator
        ? [{ id: CATALOG_PAGE, label: 'Catalog', icon: settingsIcons.catalog, href: `/${CATALOG_PAGE}`, group }]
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
          .creatable=${this.operator || this.selfService}
          @desk-change=${this.#loadTenants}
          @desk-open=${(event: CustomEvent<string>) => this.#open(event.detail)}
        ></desk-workspaces-page>
      `;
    }

    if (isIn(this.path, SETTINGS_PAGE)) {
      return this.#settingsPage();
    }

    if (this.path === CATALOG_PAGE && this.operator) {
      return html`<desk-catalog-page></desk-catalog-page>`;
    }

    return html`
      <ui-status-view
        kind="not-found"
        message="There is no such workspace, or you are no member of it."
        action-label="Your workspaces"
        @action=${() => this.#open('')}
      ></ui-status-view>
    `;
  }

  #tenantContent(tenant: Tenant, active: string, host: ShellHost) {
    if (this.error) {
      return html`
        <ui-status-view kind="error" heading="The apps could not be loaded" message=${this.error}></ui-status-view>
      `;
    }

    if (active === ADMIN_PAGE && tenant.role === 'admin') {
      const base = `${tenant.slug}/${ADMIN_PAGE}`;

      return html`
        <desk-admin-page
          .host=${host}
          .apps=${this.apps}
          .operator=${this.operator}
          .basePath=${base}
          .path=${this.path.slice(base.length + 1)}
          @desk-change=${this.#adminChanged}
          @desk-close=${this.#closeShown}
          @desk-open=${(event: CustomEvent<string>) => this.#open(event.detail)}
        ></desk-admin-page>
      `;
    }

    if (active === SETTINGS_PAGE) {
      return this.#settingsPage(true);
    }

    const app = this.apps.find(({ id }) => id === active);

    if (app) {
      // A view per tenant and app: another tenant's app of the same id starts anew.
      return keyed(`${tenant.id}/${app.id}`, html`<desk-app-view .host=${host} .app=${app}></desk-app-view>`);
    }

    return active === '' ? html`` : html`<ui-status-view kind="not-found"></ui-status-view>`;
  }

  /** A change there shows in the shell: the user's name, and the locale of an app's host. */
  #settingsPage(closable = false) {
    // The settings' own path, with the tenant before it or without one, and what follows it.
    const at = this.path.indexOf(SETTINGS_PAGE) + SETTINGS_PAGE.length;

    return html`
      <desk-settings-page
        .userId=${this.session?.user.id ?? ''}
        .profile=${this.profile}
        .tenants=${this.tenants ?? []}
        .email=${this.session?.user.email ?? ''}
        .basePath=${this.path.slice(0, at)}
        .path=${this.path.slice(at + 1)}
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
          { label: 'Profile', icon: settingsIcons.personal, onSelect: () => this.#open(`${settings}/account/profile`) },
        ],
      },
      { items: [{ label: 'Workspaces', icon: settingsIcons.workspaces, onSelect: () => this.#open('') }] },
      { items: [{ label: 'Sign out', icon: settingsIcons.signOut, onSelect: () => void supabase?.auth.signOut() }] },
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

  /** The top bar's actions: "Settings", a menu of everything there is to set, by what the user may. */
  #actions(tenant: Tenant | undefined): TopBarAction[] {
    const search: TopBarAction[] = this.narrow
      ? [{ id: 'search', label: 'Search', icon: settingsIcons.search, onSelect: this.#showSearch, pinned: true }]
      : [];

    const menu: MenuEntry[] = [
      {
        label: 'Personal settings',
        icon: settingsIcons.personal,
        onSelect: () => this.#open(tenant ? `${tenant.slug}/${SETTINGS_PAGE}` : SETTINGS_PAGE),
      },
    ];

    if (tenant?.role === 'admin') {
      menu.push({
        label: tenant.name,
        items: [
          {
            label: 'Administration',
            icon: settingsIcons.admin,
            onSelect: () => this.#open(`${tenant.slug}/${ADMIN_PAGE}`),
          },
        ],
      });
    }

    if (this.operator) {
      menu.push({
        label: 'Instance',
        items: [{ label: 'Catalog', icon: settingsIcons.catalog, onSelect: () => this.#open(CATALOG_PAGE) }],
      });
    }

    return [
      ...search,
      ...(tenant ? [this.#bell(tenant)] : []),
      { id: 'settings', label: 'Settings', icon: settingsIcons.settings, menu, pinned: true },
    ];
  }

  async #start() {
    try {
      [this.operator, this.selfService] = await Promise.all([
        isOperator(),
        isSelfService(),
        loadSettings(),
        this.#loadProfile(),
      ]);
      await this.#loadTenants();

      const start = this.path === '' ? this.#startPath() : '';

      if (start) {
        history.replaceState(null, '', `/${start}`);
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

    if (start === 'default') {
      const tenant = tenants.find(({ id }) => id === default_tenant);

      if (tenant) {
        return tenant.slug;
      }
    }

    // With one tenant there is nothing to choose.
    return tenants.length === 1 ? (tenants[0]?.slug ?? '') : '';
  }

  async #loadProfile() {
    this.profile = await loadProfile(this.session?.user.id ?? '');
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
      void loadNotifications(tenant, userId, NOTIFICATION_COUNT).then(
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

    void markRead(this.session?.user.id ?? '', ids).catch((error: unknown) =>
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
        icon: app?.icon || settingsIcons.apps,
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
    this.tenants = await loadTenants(this.session?.user.id ?? '');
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
      await savePins(tenantId, this.session?.user.id ?? '', this.pinned);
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
        ? await Promise.all([loadTenantApps(tenant), loadMyGroups(tenant, userId), loadPins(tenant, userId)])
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

  #navigate(event: CustomEvent<NavTreeNavigateDetail>) {
    const { tenant } = this.#place;

    // Only the cockpit's own: an app inside may fire `navigate` too.
    if (tenant && event.target instanceof HTMLElement && event.target.localName === 'ui-cockpit') {
      event.preventDefault();
      this.#open(event.detail.id === '' ? tenant.slug : `${tenant.slug}/${appIdOf(event.detail.id)}`);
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

      this.#open(next === undefined ? tenant.slug : `${tenant.slug}/${next}`);
    }

    this.open = open;
  }

  #open(path: string) {
    history.pushState(null, '', `/${path}`);
    this.#followUrl();
  }
}

/** Whether a path is a page or a page below it. */
function isIn(path: string, page: string): boolean {
  return path === page || path.startsWith(`${page}/`);
}

customElements.define('desk-shell', DeskShell);
