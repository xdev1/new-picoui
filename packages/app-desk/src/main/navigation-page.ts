import { css, html, LitElement, render } from 'lit';

import type { RowGroup, RowMove, TableController } from 'picoui';
import { createDataTableController, DialogsController, groupAction, localPage, singleRowAction } from 'picoui';
import 'picoui/badge';
import 'picoui/button';
import 'picoui/checkbox-group';
import 'picoui/data-table';
import 'picoui/form-layout';
import 'picoui/page-header';
import 'picoui/text-field';

import type { AppRecord } from './apps.js';
import { messageOf } from './apps.js';
import type { AppPlacement } from './navigation.js';
import { placementsOf, saveNavigation } from './navigation.js';
import { pageStyles } from './page-styles.js';
import { settingsIcons } from './settings-icons.js';
import type { Tenant } from './tenants.js';
import type { AppAccess } from './tenants.js';
import { loadAppAccess } from './tenants.js';

/** The longest name of a menu or a folder. */
const NAME_LENGTH = 40;

/** An app at its place, a row of the table. */
type PlacedApp = AppPlacement & {
  name: string;
  description: string;
  icon: string;
  /** Who the app is for, in words; `restricted`: not every member. */
  audience: string;
  restricted: boolean;
};

/**
 * A tenant's navigation, for its administrators: which apps are directly in the top bar, which in a menu of it,
 * and in which folder there, in the bar's order. A table with a group per menu; a row is moved by its handle, also
 * into another menu, or placed by name. Every change is saved at once. Fires `desk-change`.
 */
class DeskNavigationPage extends LitElement {
  static override properties = {
    tenant: { attribute: false },
    apps: { attribute: false },
  };

  static override styles = [
    pageStyles,
    css`
      /* What the table shows of the page's is in a box of its own, which its place lays out. */
      .cell {
        display: contents;
      }

      .icon {
        display: block;
        flex: none;
        width: 1.125em;
        height: 1.125em;
        background: currentcolor;
        mask: center / contain no-repeat;
      }

      /* An app: its icon on a tile, its name above what it is. */
      .app {
        display: flex;
        gap: 0.75em;
        align-items: center;
        min-width: 0;
        padding-block: 0.25em;
      }

      .tile {
        display: grid;
        flex: none;
        place-items: center;
        width: 2.25em;
        height: 2.25em;
        border-radius: 0.5em;
        background: color-mix(in srgb, var(--ui-color-accent, currentcolor) 12%, transparent);
        color: var(--ui-color-accent, currentcolor);
      }

      .texts {
        display: grid;
        min-width: 0;
      }

      .name {
        font-weight: 600;
      }

      .description,
      .muted {
        overflow: hidden;
        font-size: 0.875em;
        text-overflow: ellipsis;
        white-space: nowrap;
        opacity: 0.65;
      }

      /* A folder, like a path's part. */
      .folder {
        display: inline-flex;
        gap: 0.4em;
        align-items: center;
      }

      .folder .icon {
        opacity: 0.65;
      }

      /* A group's header: the bar itself, or a menu of it. */
      .group {
        display: inline-flex;
        gap: 0.6em;
        align-items: center;
      }

      .group .muted {
        font-weight: normal;
      }

      .dialog-form {
        min-width: 22em;
      }
    `,
  ];

  declare tenant: Tenant | null;
  /** The tenant's installed apps. */
  declare apps: readonly AppRecord[];

  readonly #dialogs = new DialogsController(this);

  /**
   * The navigation as it was saved last: the tenant's when the page opens, then what was changed here (the shell
   * loads the tenant again after each change, later than the page has it).
   */
  #saved: unknown;

  /** The tenant `#saved` is of. */
  #tenantId = '';

  /** `#saved` for the apps there are now; they may come after the tenant. */
  #placements: readonly AppPlacement[] = [];

  readonly #table: TableController<PlacedApp> = createDataTableController<PlacedApp>({
    source: async (query) =>
      localPage(await this.#rows(), query, {
        search: ['name', 'description', 'group', 'folder'],
        groupBy: 'group',
        groupOrder: [''],
      }),
    rowKey: 'app',
    groupBy: 'group',
    renderGroup: (group) => groupNodeOf(group),
    columns: [
      { key: 'name', header: 'App', width: 3, render: (row) => appNodeOf(row) },
      { key: 'folder', header: 'Folder', width: 2, render: (row) => folderNodeOf(row) },
      { key: 'audience', header: 'Shown to', width: 2, render: (row) => audienceNodeOf(row) },
    ],
    reorder: (move) => this.#moved(move),
    actions: [
      singleRowAction<PlacedApp>('place', (row) => this.#place(row), {
        icon: settingsIcons.navigation,
        tip: 'Choose menu and folder',
        default: true,
      }),
      groupAction<PlacedApp>('earlier', ({ key }) => this.#moveMenu(key, -1), {
        icon: settingsIcons.up,
        tip: 'Move the menu earlier in the bar',
      }),
      groupAction<PlacedApp>('later', ({ key }) => this.#moveMenu(key, 1), {
        icon: settingsIcons.down,
        tip: 'Move the menu later in the bar',
      }),
      groupAction<PlacedApp>('rename', ({ key }) => this.#renameMenu(key), {
        icon: settingsIcons.rename,
        tip: 'Rename the menu',
      }),
    ],
    empty: 'No apps installed yet.',
  });

  constructor() {
    super();

    this.tenant = null;
    this.apps = [];
  }

  override willUpdate() {
    const { tenant } = this;

    if (tenant?.id !== this.#tenantId) {
      this.#tenantId = tenant?.id ?? '';
      this.#saved = tenant?.navigation;
    }

    this.#placements = placementsOf(this.#saved, this.apps);
  }

  override render() {
    return html`
      <ui-page-header
        heading="Navigation"
        subheading="Where the apps are in the top bar. Drag an app, or choose its menu and folder. Everybody may pin apps of a menu in front of the bar."
      >
        <ui-button slot="actions" type="button" variant="primary" @click=${this.#newMenu}>New menu</ui-button>
      </ui-page-header>

      <ui-data-table
        .controller=${this.#table}
        footer="never"
        page-size="500"
        row-action-look="icon"
        searchable
      ></ui-data-table>
    `;
  }

  override updated(changed: Map<string, unknown>) {
    if ((changed.has('tenant') || changed.has('apps')) && changed.get('tenant') !== undefined) {
      void this.#table.reload();
    }
  }

  /** The apps at their places, each with who it is for. */
  async #rows(): Promise<PlacedApp[]> {
    const access = this.#tenantId ? await loadAppAccess(this.#tenantId) : new Map<string, AppAccess>();

    return this.#placements.flatMap((placement) => {
      const app = this.apps.find(({ id }) => id === placement.app);
      const audience = access.get(placement.app);
      const names = (audience?.groups ?? []).map(({ name }) => name).sort((one, other) => one.localeCompare(other));

      return app
        ? [{
          ...placement,
          name: app.name,
          description: app.description ?? '',
          icon: app.icon ?? '',
          restricted: audience?.restricted ?? false,
          audience: !audience?.restricted
            ? 'Everyone'
            : names.length > 0
            ? names.join(', ')
            : 'Administrators only',
        }]
        : [];
    });
  }

  /** The menus' names, in the bar's order. */
  #menus(): string[] {
    return [...new Set(this.#placements.map(({ group }) => group))].filter((name) => name !== '');
  }

  /** The menu there is of a typed name (its case does not count), else the name. */
  #menuOf(typed: string): string {
    const name = typed.trim();

    return this.#menus().find((menu) => menu.toLowerCase() === name.toLowerCase()) ?? name;
  }

  /** A row was dragged: to another place of its menu, or into another one, where it has no folder at first. */
  async #moved({ row, group, after, before }: RowMove<PlacedApp>) {
    const target = group ?? row.group;
    const moved = { app: row.app, group: target, folder: target === row.group ? row.folder : '' };
    const rest = this.#placements.filter(({ app }) => app !== row.app);

    const index = after
      ? rest.findIndex(({ app }) => app === after.app) + 1
      : before
      ? rest.findIndex(({ app }) => app === before.app)
      : rest.length;

    await this.#save(rest.toSpliced(index, 0, moved));
  }

  async #place(row: PlacedApp) {
    const menus = this.#menus();
    const folders = [...new Set(this.#placements.map(({ folder }) => folder))].filter((name) => name !== '');

    const menu = fieldOf({
      label: 'Menu',
      name: 'menu',
      value: row.group,
      description: `Empty: directly in the bar.${menus.length > 0 ? ` There are: ${menus.join(', ')}.` : ''}`,
    });

    const folder = fieldOf({
      label: 'Folder',
      name: 'folder',
      value: row.folder,
      description: `A part of the menu; empty: none.${folders.length > 0 ? ` There are: ${folders.join(', ')}.` : ''}`,
    });

    const form = document.createElement('ui-form-layout');

    form.className = 'dialog-form';
    form.append(menu, folder);

    const answer = await this.#dialogs.form({
      title: `Place "${row.name}"`,
      content: form,
      buttons: { confirm: 'Save' },
    });

    if (answer.canceled) {
      return;
    }

    const group = this.#menuOf(menu.value);
    const placed = { app: row.app, group, folder: group ? folder.value.trim() : '' };

    // In another menu it is the last one.
    await this.#save(
      group === row.group
        ? this.#placements.map((placement) => (placement.app === row.app ? placed : placement))
        : [...this.#placements.filter(({ app }) => app !== row.app), placed],
    );
  }

  /** A menu of a name, with the apps chosen for it: a menu is there while it has an app. */
  async #newMenu() {
    const name = fieldOf({ label: 'Name', name: 'name', value: '', description: '' });

    name.required = true;

    const apps = Object.assign(document.createElement('ui-checkbox-group'), {
      label: 'Apps',
      required: true,
      options: this.#placements.flatMap(({ app: id, group }) => {
        const app = this.apps.find((candidate) => candidate.id === id);

        return app ? [{ value: id, label: app.name, description: group ? `Now in "${group}"` : 'Now in the bar' }] : [];
      }),
    });

    const form = document.createElement('ui-form-layout');

    form.className = 'dialog-form';
    form.append(name, apps);

    const answer = await this.#dialogs.form({ title: 'New menu', content: form, buttons: { confirm: 'Create' } });

    if (answer.canceled) {
      return;
    }

    const group = this.#menuOf(name.value);
    const chosen = this.#placements.filter(({ app }) => apps.values.includes(app));

    await this.#save([
      ...this.#placements.filter((placement) => !chosen.includes(placement)),
      ...chosen.map(({ app }) => ({ app, group, folder: '' })),
    ]);
  }

  /** A menu one place earlier or later in the bar. */
  async #moveMenu(name: string, step: -1 | 1) {
    const menus = this.#menus();
    const index = menus.indexOf(name);
    const other = menus[index + step];

    if (name === '' || other === undefined) {
      void this.#dialogs.info({
        content: name === ''
          ? 'The apps directly in the bar always come before the menus.'
          : `"${name}" is the ${step < 0 ? 'first' : 'last'} menu already.`,
      });

      return;
    }

    menus[index] = other;
    menus[index + step] = name;

    await this.#save(['', ...menus].flatMap((menu) => this.#placements.filter(({ group }) => group === menu)));
  }

  async #renameMenu(name: string) {
    if (name === '') {
      void this.#dialogs.info({ content: 'These apps are in no menu: there is nothing to rename.' });

      return;
    }

    const answer = await this.#dialogs.prompt({
      title: 'Rename menu',
      label: 'Name',
      value: name,
      required: true,
      maxLength: NAME_LENGTH,
      buttons: { confirm: 'Rename' },
    });

    if (!answer.canceled) {
      const group = answer.value.trim();

      await this.#save(
        this.#placements.map((placement) => (placement.group === name ? { ...placement, group } : placement)),
      );
    }
  }

  /** The new navigation: the menus' apps together, in the order of each menu's first app. */
  async #save(placements: readonly AppPlacement[]) {
    const groups = [...new Set(placements.map(({ group }) => group))];
    const ordered = groups.flatMap((name) => placements.filter(({ group }) => group === name));

    try {
      await saveNavigation(this.#tenantId, ordered);
      this.#saved = ordered;
      this.#placements = ordered;
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }

    await this.#table.reload();
  }
}

/** A text field of a dialog. */
function fieldOf(props: { label: string; name: string; value: string; description: string }) {
  return Object.assign(document.createElement('ui-text-field'), { ...props, maxLength: NAME_LENGTH });
}

/** A template as a node, for a place of the table. */
function nodeOf(template: unknown): Node {
  const node = document.createElement('span');

  node.className = 'cell';
  render(template, node);

  return node;
}

const iconOf = (image: string) => html`<span class="icon" style="mask-image: ${image}"></span>`;

/** An app's icon, its name and what it is. */
function appNodeOf({ name, description, icon }: PlacedApp): Node {
  return nodeOf(html`
    <span class="app">
      <span class="tile">${iconOf(icon || settingsIcons.catalog)}</span>
      <span class="texts">
        <span class="name">${name}</span>
        ${description ? html`<span class="description">${description}</span>` : ''}
      </span>
    </span>
  `);
}

function folderNodeOf({ group, folder }: PlacedApp): Node | string {
  if (folder) {
    return nodeOf(html`<span class="folder">${iconOf(settingsIcons.folder)}${folder}</span>`);
  }

  return group ? nodeOf(html`<span class="muted">No folder</span>`) : '';
}

/** Who sees the app's entry, as a badge: a restricted one stands out. */
function audienceNodeOf({ audience, restricted }: PlacedApp): Node {
  return Object.assign(document.createElement('ui-badge'), {
    textContent: audience,
    tone: restricted ? 'warning' : 'neutral',
    appearance: restricted ? 'tinted' : 'outlined',
  });
}

/** A group's header: the bar itself, or one of its menus, with the number of its apps. */
function groupNodeOf({ key, rows, total }: RowGroup<PlacedApp>): Node {
  const count = total ?? rows.length;

  return nodeOf(html`
    <span class="group">
      ${iconOf(key === '' ? settingsIcons.bar : settingsIcons.menu)}
      <span>${key === '' ? 'Directly in the bar' : key}</span>
      <span class="muted">${key === '' ? '' : 'Menu · '}${count === 1 ? '1 app' : `${count} apps`}</span>
    </span>
  `);
}

customElements.define('desk-navigation-page', DeskNavigationPage);
