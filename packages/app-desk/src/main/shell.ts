import type { Session } from '@supabase/supabase-js';
import { css, html, LitElement } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

import type {
  CockpitCloseDetail,
  CockpitPage,
  MenuEntry,
  NavTreeItem,
  NavTreeNavigateDetail,
  TopBarAction,
} from 'picoui';
import 'picoui/cockpit';
import 'picoui/status-view';

import './admin-page.js';
import './app-view.js';

import { APP_SUBTITLE, APP_TITLE } from './app-title.js';
import type { AppRecord, ShellHost } from './apps.js';
import { messageOf } from './apps.js';
import './catalog-page.js';
import type { Profile } from './profiles.js';
import { loadProfile } from './profiles.js';
import './settings-page.js';
import { currentLocale, currentSettings, currentTimeZone, lastPath, loadSettings, saveLastPath } from './settings.js';
import { settingsIcons } from './settings-icons.js';
import { supabase } from './supabase.js';
import type { Tenant } from './tenants.js';
import { isOperator, isSelfService, loadGroups, loadTenantApps, loadTenants } from './tenants.js';
import './workspaces-page.js';

/** The instance's own page, outside any tenant. */
const CATALOG_PAGE = 'desk/catalog';

/** The user's settings: outside any tenant, and with the same path after a tenant, which keeps its navigation. */
const SETTINGS_PAGE = 'desk/settings';

/** A tenant's own pages of the shell: their paths after the tenant, and their ids as the cockpit's active item. */
const ADMIN_PAGE = 'desk/admin';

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
    operator: { state: true },
    selfService: { state: true },
    profile: { state: true },
    path: { state: true },
    open: { state: true },
    error: { state: true },
  };

  static override styles = css`
    :host,
    ui-cockpit {
      display: block;
      height: 100%;
    }
  `;

  declare session: Session | null;
  /** The user's tenants; `null` until they are loaded. */
  declare tenants: readonly Tenant[] | null;
  /** The apps the current tenant has installed. */
  declare apps: readonly AppRecord[];
  /** The user's groups in the current tenant. */
  declare groups: ShellHost['groups'];
  declare operator: boolean;
  declare selfService: boolean;
  /** The user's profile; empty until it is loaded. */
  declare profile: Profile;
  /** The URL's path without the slashes at its ends. */
  declare path: string;
  /** What the user opened in the current tenant, as the taskbar shows it: the ids of apps and of the shell's pages. */
  declare open: readonly string[];
  declare error: string;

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
    this.operator = false;
    this.selfService = false;
    this.profile = { name: '', picture: '' };
    this.path = '';
    this.open = [];
    this.error = '';
    this.#followUrl();
  }

  override connectedCallback() {
    super.connectedCallback();
    addEventListener('popstate', this.#followUrl);
    void this.#start();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    removeEventListener('popstate', this.#followUrl);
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
  }

  override willUpdate() {
    const tenant = this.#place.tenant?.id ?? '';

    if (tenant !== this.#appsTenant) {
      this.#appsTenant = tenant;
      this.apps = [];
      this.groups = [];
      this.open = [];
      void this.#loadApps();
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
      ? this.apps.map((app) => ({
        id: app.id,
        label: app.name,
        description: app.description,
        href: `/${tenant.slug}/${app.id}`,
        ...(app.icon ? { icon: app.icon } : {}),
      }))
      : [];

    const active = this.#active;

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
        ${
      tenant
        ? this.#tenantContent(tenant, active, {
          supabase,
          user: { id: user.id, name, email, picture },
          tenant,
          groups: this.groups,
          locale: currentLocale(),
          timeZone: currentTimeZone(),
        })
        : this.#content()
    }
      </ui-cockpit>
    `;
  }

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
          @desk-open=${(event: CustomEvent<string>) => this.#open(event.detail)}
        ></desk-admin-page>
      `;
    }

    if (active === SETTINGS_PAGE) {
      return this.#settingsPage();
    }

    const app = this.apps.find(({ id }) => id === active);

    if (app) {
      // A view per tenant and app: another tenant's app of the same id starts anew.
      return keyed(`${tenant.id}/${app.id}`, html`<desk-app-view .host=${host} .app=${app}></desk-app-view>`);
    }

    return active === '' ? html`` : html`<ui-status-view kind="not-found"></ui-status-view>`;
  }

  /** A change there shows in the shell: the user's name, and the locale of an app's host. */
  #settingsPage() {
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
        @desk-change=${() => this.#refresh()}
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

    return [{ id: 'settings', label: 'Settings', icon: settingsIcons.settings, menu, pinned: true }];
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

  async #loadApps() {
    const tenant = this.#appsTenant;

    try {
      const [apps, groups] = tenant ? await Promise.all([loadTenantApps(tenant), loadGroups(tenant)]) : [[], []];
      const userId = this.session?.user.id ?? '';

      // Another tenant was opened meanwhile.
      if (tenant === this.#appsTenant) {
        this.apps = apps;
        this.groups = groups.filter(({ members }) => members.includes(userId)).map(({ id, name }) => ({ id, name }));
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
      this.#open(event.detail.id === '' ? tenant.slug : `${tenant.slug}/${event.detail.id}`);
    }
  }

  /** A task of the taskbar was closed; the shown one gives way to the one opened last, else to the start page. */
  #close(event: CustomEvent<CockpitCloseDetail>) {
    const { tenant } = this.#place;
    const { id } = event.detail;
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
