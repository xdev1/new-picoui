import { css, html, LitElement } from 'lit';

import type { RowMove, TableActions, TableColumns, TableController, TableFilters } from 'picoui';
import {
  createDataTableController,
  DialogsController,
  localPage,
  multiRowAction,
  selectFilter,
  singleRowAction,
} from 'picoui';

import 'picoui/autocomplete-field';
import 'picoui/badge';
import 'picoui/data-table';
import 'picoui/description-list';
import 'picoui/page-header';
import 'picoui/radio-group';
import 'picoui/tabs';

import type { CatalogApp } from './apps.js';
import { messageOf } from './apps.js';
import { backend } from './backend.js';
import { placementsOf } from './navigation.js';
import { pageStyles } from './page-styles.js';
import { settingsIcons } from './settings-icons.js';
import type { AppAccess, Tenant } from './tenants.js';

const INSTALLED = 'Installed';
const AVAILABLE = 'Available';

/**
 * An app of the catalog. `status`: whether the tenant has it; `needs`: the names of the apps it needs; `audience`:
 * who an installed one is for, in words; `access`: the same as data.
 */
type Row = CatalogApp & {
  status: typeof INSTALLED | typeof AVAILABLE;
  needs: string;
  audience: string;
  access?: AppAccess;
};

/**
 * A tenant's apps, for its administrators: the catalog in two groups, the installed apps and the others, to search
 * and filter; each app to install or to uninstall, and who an installed one is for. The installed apps are in the
 * top bar's order, which moving a row changes; the others are sorted. With fixed apps (`fixed`) only the apps and
 * who each is for. Fires `desk-change`.
 */
class DeskTenantAppsPage extends LitElement {
  static override properties = {
    tenant: { attribute: false },
    fixed: { attribute: false },
    status: { state: true },
    counts: { state: true },
  };

  static override styles = [
    pageStyles,
    css`
      ui-tabs {
        margin-block-end: 0.75rem;
      }

      ui-data-table[hidden] {
        display: none;
      }
    `,
  ];

  declare tenant: Tenant | null;
  /** The instance's apps are fixed: each is installed, and none is installed or uninstalled. */
  declare fixed: boolean;
  /** The tab shown: the installed apps, or the catalog's others. */
  declare status: Row['status'];
  /** How many apps each tab has; `null`: not loaded yet. */
  declare counts: Readonly<Record<Row['status'], number>> | null;

  readonly #dialogs = new DialogsController(this);

  /** The rows of the last load. */
  #rows: readonly Row[] = [];

  /**
   * The navigation as it was saved last: the tenant's when the page opens, then what was changed here (the shell
   * loads the tenant again after each change, later than the page has it).
   */
  #navigation: unknown;

  /** The tenant `#navigation` is of. */
  #tenantId = '';

  /**
   * A table per tab: rows that are moved cannot be sorted, so the two are not one table with other parts. Both
   * are in the page, the tab's one shown.
   */
  readonly #tables: Readonly<Record<Row['status'], TableController<Row>>> = {
    [INSTALLED]: this.#tableOf(INSTALLED),
    [AVAILABLE]: this.#tableOf(AVAILABLE),
  };

  constructor() {
    super();

    this.tenant = null;
    this.fixed = false;
    this.status = INSTALLED;
    this.counts = null;
  }

  override willUpdate() {
    const { tenant } = this;

    if (tenant?.id !== this.#tenantId) {
      this.#tenantId = tenant?.id ?? '';
      this.#navigation = tenant?.navigation;
    }
  }

  override render() {
    const name = this.tenant?.name ?? 'this workspace';

    return html`
      <ui-page-header
        heading="Apps"
        subheading=${
      this.fixed
        ? `The apps of ${name}, and who each is for.`
        : `What ${name} has installed, of the registered apps.`
    }
      ></ui-page-header>

      ${
      this.fixed ? '' : html`
        <ui-tabs label="Apps" value=${this.status} @change=${this.#showTab}>
          ${[INSTALLED, AVAILABLE].map((status) => html`<ui-tab value=${status}>${this.#tabLabelOf(status)}</ui-tab>`)}
        </ui-tabs>
      `
    }

      ${
      ([INSTALLED, AVAILABLE] as const).map((status) =>
        html`
          <ui-data-table
            .controller=${this.#tables[status]}
            ?hidden=${status !== this.status}
            searchable
            reloadable
            show-total
            density="compact"
            row-action-look="icon"
          ></ui-data-table>
        `
      )
    }
    `;
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('fixed')) {
      this.#tables[INSTALLED].update(this.#partsOf(INSTALLED));
      this.#tables[AVAILABLE].update(this.#partsOf(AVAILABLE));
    }

    if (changed.has('tenant') && changed.get('tenant') !== undefined) {
      this.#reload();
    }
  }

  #reload() {
    void this.#tables[INSTALLED].reload();
    void this.#tables[AVAILABLE].reload();
  }

  #tableOf(status: Row['status']): TableController<Row> {
    const installed = status === INSTALLED;

    return createDataTableController<Row>({
      source: async (query) => {
        this.#rows = await this.#load();

        const counts = {
          [INSTALLED]: this.#rows.filter((row) => row.status === INSTALLED).length,
          [AVAILABLE]: this.#rows.filter((row) => row.status === AVAILABLE).length,
        };

        if (counts[INSTALLED] !== this.counts?.[INSTALLED] || counts[AVAILABLE] !== this.counts?.[AVAILABLE]) {
          this.counts = counts;
        }

        return localPage(installed ? this.#installed() : this.#rows.filter((row) => row.status === status), query, {
          search: ['name', 'description', 'needs'],
          filters: {
            audience: (row, value) => value === null || value === '' || this.#audienceKindOf(row) === value,
          },
          sortValue: { name: (row) => row.name.toLowerCase() },
        });
      },
      rowKey: 'id',
      ...this.#partsOf(status),
      // The installed apps have the top bar's order, the user's to change.
      ...(installed
        ? { reorder: (move: RowMove<Row>) => this.#moved(move) }
        : { defaultSort: { key: 'name', direction: 'asc' } as const }),
      renderDetail: (app) => this.#detailOf(app),
    });
  }

  /** The installed apps of the last load, in the top bar's order. */
  #installed(): readonly Row[] {
    const rows = this.#rows.filter(({ status }) => status === INSTALLED);

    return placementsOf(this.#navigation, rows).flatMap(({ app }) => rows.find(({ id }) => id === app) ?? []);
  }

  /** A row was moved: the app has that place in the bar's order, and keeps its menu and its folder. */
  async #moved({ row, after, before }: RowMove<Row>) {
    const placements = placementsOf(this.#navigation, this.#installed());
    const moved = placements.find(({ app }) => app === row.id);
    const rest = placements.filter(({ app }) => app !== row.id);

    if (!moved) {
      return;
    }

    const index = after
      ? rest.findIndex(({ app }) => app === after.id) + 1
      : before
      ? rest.findIndex(({ app }) => app === before.id)
      : rest.length;

    const ordered = rest.toSpliced(index, 0, moved);

    try {
      await backend().navigation.save(this.#tenantId, ordered);
      this.#navigation = ordered;
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
      void this.#tables[INSTALLED].reload();
    }
  }

  #tabLabelOf(status: string) {
    const count = this.counts?.[status as Row['status']];

    return count === undefined ? status : `${status} (${count})`;
  }

  #showTab(event: Event) {
    const tabs = event.currentTarget as HTMLElementTagNameMap['ui-tabs'];

    // A field's `change` inside the page bubbles here too.
    if (event.target !== tabs || tabs.value === this.status) {
      return;
    }

    this.status = tabs.value === AVAILABLE ? AVAILABLE : INSTALLED;
  }

  /** What the table of a tab has of its own: its columns, filters and actions. */
  #partsOf(status: Row['status']) {
    const installed = status === INSTALLED;

    const columns: TableColumns<Row> = [
      // Rows that are moved are not sorted.
      { key: 'name', header: 'App', width: 3, sortable: !installed, render: (app) => appOf(app) },
      { key: 'description', width: 4 },
      ...(installed
        ? [{ key: 'audience', header: 'For', width: 2, render: audienceOf } as const]
        : []),
      { key: 'needs', width: 2, hideable: true },
      { key: 'id', header: 'Id', width: '10em', sortable: !installed, hideable: true, hidden: true },
    ];

    const filters: TableFilters = installed
      ? {
        audience: {
          label: 'For',
          filter: selectFilter({
            options: [
              { value: 'everyone', label: 'Everyone' },
              { value: 'groups', label: 'Chosen groups' },
              { value: 'admins', label: 'Administrators only' },
            ],
          }),
        },
      }
      : {};

    const actions: TableActions<Row> = installed
      ? [
        singleRowAction<Row>('access', (app) => this.#setAccess(app), {
          label: 'Access',
          icon: settingsIcons.access,
          show: 'both',
          default: true,
        }),
        singleRowAction<Row>('uninstall', (app) => this.#uninstall([app]), {
          label: 'Uninstall',
          icon: settingsIcons.uninstall,
          danger: true,
        }),
        multiRowAction<Row>('uninstall-chosen', (apps) => this.#uninstall(apps), {
          label: 'Uninstall',
          icon: settingsIcons.uninstall,
          danger: true,
        }),
      ]
      : [
        singleRowAction<Row>('install', (app) => this.#install([app]), {
          label: 'Install',
          icon: settingsIcons.install,
          default: true,
        }),
        multiRowAction<Row>('install-chosen', (apps) => this.#install(apps), {
          label: 'Install',
          icon: settingsIcons.install,
        }),
      ];

    if (this.fixed) {
      return { columns, filters, actions: actions.slice(0, 1), empty: 'This workspace has no apps.' };
    }

    return {
      columns,
      filters,
      actions,
      empty: installed ? 'Nothing installed yet. See "Available".' : 'Every registered app is installed.',
    };
  }

  /** The catalog with what the tenant has installed, and who each installed app is for. */
  async #load(): Promise<readonly Row[]> {
    const { tenant } = this;

    if (!tenant) {
      return [];
    }

    const [catalog, installed, access] = await Promise.all([
      backend().catalog.list(),
      backend().tenants.apps(tenant.id),
      backend().tenants.appAccess(tenant.id),
    ]);

    return catalog.map((app) => {
      const appAccess = access.get(app.id);

      return {
        ...app,
        status: installed.some(({ id }) => id === app.id) ? INSTALLED : AVAILABLE,
        needs: app.dependencies.map((id) => catalog.find((other) => other.id === id)?.name ?? id).join(', '),
        audience: appAccess ? audienceTextOf(appAccess) : '',
        ...(appAccess ? { access: appAccess } : {}),
      };
    });
  }

  /** The audience filter's value an app has; `''`: not installed. */
  #audienceKindOf(app: Row): string {
    if (!app.access) {
      return '';
    }

    if (!app.access.restricted) {
      return 'everyone';
    }

    return app.audience === 'Administrators only' ? 'admins' : 'groups';
  }

  /** A row's details: what the columns have no room for. */
  #detailOf(app: Row): Node {
    const list = document.createElement('ui-description-list');
    const neededBy = this.#rows.filter((other) => other.dependencies.includes(app.id)).map(({ name }) => name);

    const facts: readonly (readonly [string, string])[] = [
      ['Description', app.description || 'None'],
      ['Id', app.id],
      ['Module', app.module],
      ['Needs', app.needs || 'No other app'],
      ['Needed by', neededBy.join(', ') || 'No other app'],
      ['Own administration', app.admin ? 'Yes, under "App settings"' : 'No'],
    ];

    list.style.cssText = 'display: block; padding: 0.75em 0';

    list.append(
      ...facts.map(([label, value]) =>
        Object.assign(document.createElement('ui-description-list-item'), { label, textContent: value })
      ),
    );

    return list;
  }

  /** The apps given that the tenant has not installed, and what they need, also what those need. */
  #missingFor(apps: readonly Row[]): string[] {
    const missing = new Set<string>();

    const collect = (ids: readonly string[]) => {
      for (const id of ids) {
        const row = this.#rows.find((candidate) => candidate.id === id);

        if (row && row.status === AVAILABLE && !missing.has(id)) {
          missing.add(id);
          collect(row.dependencies);
        }
      }
    };

    collect(apps.flatMap(({ dependencies }) => dependencies));

    return [...missing].filter((id) => !apps.some((app) => app.id === id));
  }

  async #install(apps: readonly Row[]) {
    if (apps.length === 0) {
      return;
    }

    const missing = this.#missingFor(apps).map((id) => this.#rows.find((row) => row.id === id)?.name ?? id);

    if (missing.length > 0) {
      const what = apps.length === 1 ? `"${apps[0]?.name}" needs` : 'These apps need';

      const answer = await this.#dialogs.confirm({
        content: `${what} more apps. This also installs: ${missing.join(', ')}.`,
        buttons: { confirm: 'Install all' },
      });

      if (answer.canceled) {
        return;
      }
    }

    await this.#run(async () => {
      for (const app of apps) {
        await backend().tenants.install(this.tenant?.id ?? '', app.id);
      }
    });
  }

  async #setAccess(app: Row) {
    const everyone = document.createElement('ui-radio-group');
    const groups = document.createElement('ui-autocomplete-field');
    const content = document.createElement('div');
    const tenant = this.tenant?.id ?? '';

    Object.assign(everyone, {
      label: 'Who may use it',
      options: [
        { value: 'everyone', label: 'Every member' },
        { value: 'groups', label: 'Only chosen groups', description: 'And the administrators' },
      ],
      value: app.access?.restricted ? 'groups' : 'everyone',
    });

    // Found by typing: a workspace may have many groups.
    Object.assign(groups, {
      label: 'Groups',
      description: 'Type to find a group.',
      multiple: true,
      minQueryLength: 0,
      load: async (query: string) =>
        (await backend().groups.find(tenant, { query, take: 20 })).rows.map(({ id, name, size }) => ({
          value: id,
          label: name,
          description: size === 1 ? '1 member' : `${size} members`,
        })),
      selectedOptions: (app.access?.groups ?? []).map(({ id, name }) => ({ value: id, label: name })),
      hidden: !app.access?.restricted,
    });

    everyone.addEventListener('change', () => {
      groups.hidden = everyone.value !== 'groups';
    });

    content.style.cssText = 'display: grid; gap: 1em';
    content.append(everyone, groups);

    const answer = await this.#dialogs.form({
      title: `Access to "${app.name}"`,
      content,
      buttons: { confirm: 'Save' },
    });

    if (!answer.canceled) {
      const restricted = everyone.value === 'groups';

      await this.#run(() => backend().tenants.setAppAccess(tenant, app.id, restricted, groups.values));
    }
  }

  async #uninstall(apps: readonly Row[]) {
    const what = apps.length === 1 ? `"${apps[0]?.name}"` : apps.map(({ name }) => name).join(', ');

    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Uninstall ${what}? What this workspace has in ${apps.length === 1 ? 'it' : 'them'} is deleted.`,
      buttons: { confirm: 'Uninstall' },
    });

    if (answer.canceled) {
      return;
    }

    // An app that another chosen one needs goes after it: the database refuses to take a needed app away.
    const order: Row[] = [];
    const left = [...apps];

    while (left.length > 0) {
      const index = left.findIndex((app) => !left.some((other) => other.dependencies.includes(app.id)));

      order.push(...left.splice(Math.max(index, 0), 1));
    }

    await this.#run(async () => {
      for (const app of order) {
        await backend().tenants.uninstall(this.tenant?.id ?? '', app.id);
      }
    });
  }

  async #run(change: () => Promise<unknown>) {
    try {
      await change();
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }

    this.#reload();
  }
}

/** An app's icon, else the start of its name, on a light ground of the accent, before its name. */
function appOf(app: Row): Node {
  const cell = document.createElement('span');
  const tile = document.createElement('span');
  const name = Object.assign(document.createElement('span'), { textContent: app.name });

  cell.style.cssText = 'display: inline-flex; align-items: center; gap: 0.625em';
  name.style.cssText = 'font-weight: 600';

  tile.style.cssText = 'display: inline-grid; flex: none; place-items: center; width: 1.875em; height: 1.875em;'
    + ' border-radius: 0.375em; font-size: 0.8em; font-weight: 600; text-transform: uppercase;'
    + ' color: var(--ui-color-accent, currentcolor);'
    + ' background: color-mix(in srgb, var(--ui-color-accent, currentcolor) 12%, transparent)';

  if (app.icon) {
    const icon = document.createElement('span');

    icon.style.cssText = `width: 1.25em; height: 1.25em; background: currentcolor; mask: ${app.icon} center / contain`
      + ' no-repeat';

    tile.append(icon);
  } else {
    tile.textContent = app.name.slice(0, 2);
  }

  cell.append(tile, name);

  return cell;
}

/** Who an installed app is for, as a badge: a restricted one stands out. */
function audienceOf(app: Row): Node | string {
  if (!app.access) {
    return '';
  }

  return Object.assign(document.createElement('ui-badge'), {
    textContent: app.audience,
    tone: app.access.restricted ? 'warning' : 'neutral',
    appearance: app.access.restricted ? 'tinted' : 'outlined',
  });
}

/** Who an installed app is for, in words. */
function audienceTextOf(access: AppAccess): string {
  if (!access.restricted) {
    return 'Everyone';
  }

  const names = access.groups.map(({ name }) => name).sort((one, other) => one.localeCompare(other));

  return names.length > 0 ? names.join(', ') : 'Administrators only';
}

customElements.define('desk-tenant-apps-page', DeskTenantAppsPage);
