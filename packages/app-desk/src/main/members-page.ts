import { css, html, LitElement } from 'lit';

import type { TableActions, TableColumns, TableController, TableFilters } from 'picoui';
import {
  autocompleteFilter,
  createDataTableController,
  DialogsController,
  generalAction,
  multiRowAction,
  selectFilter,
  singleRowAction,
  textFilter,
} from 'picoui';
import 'picoui/autocomplete-field';
import 'picoui/badge';
import 'picoui/data-table';
import 'picoui/description-list';
import 'picoui/page-header';
import 'picoui/radio-group';
import 'picoui/tabs';
import 'picoui/text';

import type { AppRecord } from './apps.js';
import { messageOf } from './apps.js';
import { pageStyles } from './page-styles.js';
import { currentLocale } from './settings.js';
import { settingsIcons } from './settings-icons.js';
import type { AppAccess, Member, Tenant, TenantRole } from './tenants.js';
import {
  addGroupMembers,
  addMember,
  findGroups,
  findMembers,
  loadAppAccess,
  loadMyGroups,
  loadTenantApps,
  loadTenantCounts,
  removeGroupMembers,
  removeMembers,
  saveMember,
  setRoles,
} from './tenants.js';

const roleNames = { admin: 'Administrator', member: 'Member' } as const;

const CURRENT = 'current';
const FORMER = 'former';

const tabNames = { [CURRENT]: 'Members', [FORMER]: 'Former members' } as const;

type Status = typeof CURRENT | typeof FORMER;

/** The table's sort keys as the database names them. */
const sortKeys = { email: 'email', role: 'role', added_at: 'added', last_seen: 'seen' } as const;

/** A tenant's installed apps, and who each is for. */
type Apps = { apps: readonly AppRecord[]; access: ReadonlyMap<string, AppAccess> };

/**
 * A tenant's members, for its administrators, in two tabs: the members (to add one by their email address, to edit
 * one or several: the role, the groups; to remove them) and the former ones (to add again).
 */
class DeskMembersPage extends LitElement {
  static override properties = {
    tenant: { attribute: false },
    userId: { attribute: false },
    status: { state: true },
    counts: { state: true },
  };

  static override styles = [
    pageStyles,
    css`
      ui-tabs {
        margin-block-end: 0.75rem;
      }
    `,
  ];

  declare tenant: Tenant | null;
  /** The signed-in user, who cannot change or remove their own membership: a tenant keeps an administrator. */
  declare userId: string;
  /** The tab shown: the members, or the former ones. */
  declare status: Status;
  /** How many members each tab has; `null`: not loaded yet. */
  declare counts: Readonly<Record<Status, number>> | null;

  readonly #dialogs = new DialogsController(this);

  /** The tenant's apps, for the rows' details: asked with the first details after a load. */
  #apps: Promise<Apps> | undefined;

  // Paged, searched, filtered and sorted by the database: a workspace may have many members.
  readonly #table: TableController<Member> = createDataTableController<Member>({
    source: async ({ search, sort, page, pageSize, filters }) => {
      const { tenant } = this;

      if (!tenant) {
        return { rows: [], total: 0 };
      }

      const { name, role, group } = filters;
      const former = this.status === FORMER;

      this.#apps = undefined;
      void this.#count(tenant.id);

      return findMembers(tenant.id, {
        query: search,
        name: textOf(name),
        status: former ? FORMER : role === 'admin' || role === 'member' ? role : CURRENT,
        ...(!former && typeof group === 'string' && group !== '' ? { inGroup: group } : {}),
        sort: sortKeys[sort?.key as keyof typeof sortKeys] ?? 'name',
        descending: sort?.direction === 'desc',
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
    },
    rowKey: 'user_id',
    ...this.#partsOf(CURRENT),
    defaultSort: { key: 'name', direction: 'asc' },
    renderDetail: (member) => this.#detailOf(member),
  });

  constructor() {
    super();

    this.tenant = null;
    this.userId = '';
    this.status = CURRENT;
    this.counts = null;
  }

  override render() {
    return html`
      <ui-page-header heading="Members" subheading=${`Who works in ${this.tenant?.name ?? 'this workspace'}.`}>
      </ui-page-header>

      <ui-tabs label="Members" value=${this.status} @change=${this.#showTab}>
        ${
      ([CURRENT, FORMER] as const).map((status) => html`<ui-tab value=${status}>${this.#tabLabelOf(status)}</ui-tab>`)
    }
      </ui-tabs>

      <ui-data-table
        .controller=${this.#table}
        searchable
        reloadable
        show-total
        striped
        density="compact"
        row-action-look="icon"
      ></ui-data-table>
    `;
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('tenant') && changed.get('tenant') !== undefined) {
      void this.#table.reload();
    }
  }

  #tabLabelOf(status: Status) {
    const count = this.counts?.[status];

    return count === undefined ? tabNames[status] : `${tabNames[status]} (${count.toLocaleString(currentLocale())})`;
  }

  #showTab(event: Event) {
    const tabs = event.currentTarget as HTMLElementTagNameMap['ui-tabs'];

    // A field's `change` inside the page bubbles here too.
    if (event.target !== tabs || tabs.value === this.status) {
      return;
    }

    this.status = tabs.value === FORMER ? FORMER : CURRENT;
    this.#table.update(this.#partsOf(this.status));
    void this.#table.reload();
  }

  async #count(tenant: string) {
    try {
      const { members, former } = await loadTenantCounts(tenant);

      if (members !== this.counts?.[CURRENT] || former !== this.counts?.[FORMER]) {
        this.counts = { [CURRENT]: members, [FORMER]: former };
      }
    } catch {
      // The tabs stay without their counts.
    }
  }

  /** What the table of a tab has of its own: its columns, filters and actions. */
  #partsOf(status: Status) {
    const former = status === FORMER;
    const others = (members: readonly Member[]) => members.filter(({ user_id }) => user_id !== this.userId);

    const columns: TableColumns<Member> = [
      { key: 'name', width: 3, sortable: true, render: (member) => personOf(member, () => void this.#edit(member)) },
      { key: 'email', width: 3, sortable: true },
      ...(former
        ? []
        : [
          { key: 'role', width: '10em', sortable: true, render: (member: Member) => roleOf(member) } as const,
          { key: 'groups', width: 2, hideable: true, render: (member: Member) => badgesOf(member.groups) } as const,
        ]),
      {
        key: 'added_at',
        header: former ? 'Added' : 'Member since',
        width: '9em',
        sortable: true,
        hideable: true,
        render: (member) => dayOf(member.added_at),
      },
      {
        key: 'last_seen',
        header: 'Last sign-in',
        width: '9em',
        sortable: true,
        hideable: true,
        render: (member) => dayOf(member.last_seen),
      },
      { key: 'added_by', header: 'Added by', width: 2, hideable: true, hidden: true },
    ];

    const filters: TableFilters = this.#filters(former);

    const actions: TableActions<Member> = former
      ? [
        singleRowAction<Member>('add-again', (member) => this.#addAgain([member]), {
          label: 'Add again',
          icon: settingsIcons.addMember,
          default: true,
        }),
        multiRowAction<Member>('add-again-chosen', (members) => this.#addAgain(members), {
          label: 'Add again',
          icon: settingsIcons.addMember,
          variant: 'subtle',
        }),
      ]
      : [
        generalAction('add', () => void this.#add(), {
          label: 'Add member',
          icon: settingsIcons.add,
          variant: 'primary',
        }),
        singleRowAction<Member>('edit', (member) => this.#edit(member), {
          label: 'Edit',
          icon: settingsIcons.rename,
          default: true,
        }),
        singleRowAction<Member>('remove', (member) => this.#remove([member]), {
          label: 'Remove',
          icon: settingsIcons.removeMember,
          danger: true,
          contextMenu: false,
          visible: (member) => member.user_id !== this.userId,
        }),
        multiRowAction<Member>('to-group', (members) => this.#changeGroup(members, true), {
          label: 'Add to group',
          icon: settingsIcons.groups,
          variant: 'subtle',
        }),
        multiRowAction<Member>('from-group', (members) => this.#changeGroup(members, false), {
          label: 'Remove from group',
          icon: settingsIcons.leaveGroup,
          variant: 'subtle',
        }),
        {
          type: 'menu',
          key: 'role',
          label: 'Role',
          icon: settingsIcons.admin,
          actions: [
            multiRowAction<Member>('make-admin', (members) => this.#setRoles(members, 'admin'), {
              label: 'Make administrator',
            }),
            multiRowAction<Member>('make-member', (members) => this.#setRoles(others(members), 'member'), {
              label: 'Make member',
            }),
          ],
        },
        multiRowAction<Member>('remove-chosen', (members) => this.#remove(others(members)), {
          label: 'Remove',
          icon: settingsIcons.removeMember,
          danger: true,
        }),
      ];

    return {
      columns,
      filters,
      actions,
      empty: former ? 'Nobody was removed from this workspace.' : 'No members found.',
    };
  }

  /** The filters of a tab: the name, and for the members their role and a group. */
  #filters(former: boolean): TableFilters {
    const name = { label: 'Name', filter: textFilter() };

    if (former) {
      return { name };
    }

    return {
      name,
      role: {
        label: 'Role',
        filter: selectFilter({
          options: [
            { value: 'admin', label: 'Administrator' },
            { value: 'member', label: 'Member' },
          ],
        }),
      },
      // Found by typing: a workspace may have many groups.
      group: {
        label: 'Group',
        filter: autocompleteFilter({
          minQueryLength: 0,
          load: async (query) =>
            (await findGroups(this.tenant?.id ?? '', { query, take: 20 })).rows.map(({ id, name }) => ({
              value: id,
              label: name,
            })),
        }),
      },
    };
  }

  /** A row's details: what the columns have no room for, and the apps the member may use. */
  #detailOf(member: Member): Node {
    const list = document.createElement('ui-description-list');
    const apps = Object.assign(document.createElement('ui-description-list-item'), {
      label: 'Apps',
      textContent: 'Loading…',
    });

    const facts: readonly (readonly [string, string])[] = [
      ['Email address', member.email],
      ...(member.removed ? [] : [['Groups', member.groups.join(', ') || 'None'] as const]),
      [member.removed ? 'Added' : 'Member since', timeOf(member.added_at)],
      ['Added by', member.added_by ?? 'Unknown'],
      ['Last sign-in', timeOf(member.last_seen, 'Never')],
      ['User id', member.user_id],
    ];

    list.style.cssText = 'display: block; padding: 0.75em 0';

    list.append(
      ...facts.map(([label, value]) =>
        Object.assign(document.createElement('ui-description-list-item'), { label, textContent: value })
      ),
    );

    if (!member.removed) {
      list.children[1]?.after(apps);

      void this.#appsOf(member).then(
        (names) => (apps.textContent = names),
        (error: unknown) => (apps.textContent = messageOf(error)),
      );
    }

    return list;
  }

  /** The names of the installed apps a member may use: all for an administrator, else by their groups. */
  async #appsOf(member: Member): Promise<string> {
    const tenant = this.tenant?.id ?? '';

    this.#apps ??= Promise.all([loadTenantApps(tenant), loadAppAccess(tenant)]).then(([apps, access]) => ({
      apps,
      access,
    }));

    const { apps, access } = await this.#apps;

    const names = apps
      .filter(({ id }) => {
        const appAccess = access.get(id);

        return (
          member.role === 'admin'
          || !appAccess?.restricted
          || appAccess.groups.some(({ name }) => member.groups.includes(name))
        );
      })
      .map(({ name }) => name)
      .sort((first, second) => first.localeCompare(second));

    return names.join(', ') || 'None';
  }

  async #add() {
    const answer = await this.#dialogs.prompt({
      title: 'Add member',
      label: 'Email address of their account',
      required: true,
      buttons: { confirm: 'Add' },
    });

    if (!answer.canceled) {
      await this.#run(() => addMember(this.tenant?.id ?? '', answer.value));
    }
  }

  async #addAgain(members: readonly Member[]) {
    await this.#run(async () => {
      for (const member of members) {
        await addMember(this.tenant?.id ?? '', member.email);
      }
    });
  }

  async #setRoles(members: readonly Member[], role: TenantRole) {
    if (members.length > 0) {
      await this.#run(() => setRoles(this.tenant?.id ?? '', idsOf(members), role));
    }
  }

  /** Asks for a group, and puts the members into it (`add`) or takes them out of it. */
  async #changeGroup(members: readonly Member[], add: boolean) {
    const tenant = this.tenant?.id ?? '';
    const group = document.createElement('ui-autocomplete-field');
    const who = members.length === 1 ? (members[0]?.name || members[0]?.email) : `${members.length} members`;

    // Found by typing: a workspace may have many groups.
    Object.assign(group, {
      label: 'Group',
      description: 'Type to find a group.',
      required: true,
      minQueryLength: 0,
      load: async (query: string) =>
        (await findGroups(tenant, { query, take: 20 })).rows.map(({ id, name, size }) => ({
          value: id,
          label: name,
          description: size === 1 ? '1 member' : `${size} members`,
        })),
    });

    const answer = await this.#dialogs.form({
      title: add ? `Add ${who} to a group` : `Remove ${who} from a group`,
      content: group,
      buttons: { confirm: add ? 'Add' : 'Remove' },
    });

    if (!answer.canceled && group.value !== '') {
      await this.#run(() =>
        add ? addGroupMembers(tenant, group.value, idsOf(members)) : removeGroupMembers(group.value, idsOf(members))
      );
    }
  }

  /** The edit form of a member, in a dialog: who it is to read, the role and the groups to change. */
  async #edit(member: Member) {
    const tenant = this.tenant?.id ?? '';
    const own = member.user_id === this.userId;
    const role = document.createElement('ui-radio-group');
    const groups = document.createElement('ui-autocomplete-field');
    const content = document.createElement('div');
    let memberGroups;

    try {
      memberGroups = await loadMyGroups(tenant, member.user_id);
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });

      return;
    }

    Object.assign(role, {
      label: 'Role',
      description: own ? 'You cannot change your own role: a workspace keeps an administrator.' : '',
      appearance: 'segmented',
      options: [
        { value: 'member', label: roleNames.member },
        { value: 'admin', label: roleNames.admin },
      ],
      value: member.role,
      disabled: own,
    });

    // Found by typing: a workspace may have many groups.
    Object.assign(groups, {
      label: 'Groups',
      description: 'Type to find a group.',
      multiple: true,
      minQueryLength: 0,
      load: async (query: string) =>
        (await findGroups(tenant, { query, take: 20 })).rows.map(({ id, name, size }) => ({
          value: id,
          label: name,
          description: size === 1 ? '1 member' : `${size} members`,
        })),
      selectedOptions: memberGroups.map(({ id, name }) => ({ value: id, label: name })),
    });

    content.style.cssText = 'display: grid; gap: 1.25em';
    content.append(profileOf(member), role, groups);

    const answer = await this.#dialogs.form({
      title: 'Edit member',
      content,
      buttons: { confirm: 'Save' },
    });

    if (!answer.canceled) {
      await this.#run(() =>
        saveMember(tenant, member.user_id, role.value === 'admin' ? 'admin' : 'member', groups.values)
      );
    }
  }

  async #remove(members: readonly Member[]) {
    if (members.length === 0) {
      return;
    }

    const who = members.length === 1 ? (members[0]?.name || members[0]?.email) : `${members.length} members`;

    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Remove ${who} from this workspace? What they wrote keeps their name.`,
      buttons: { confirm: 'Remove' },
    });

    if (!answer.canceled) {
      await this.#run(() => removeMembers(this.tenant?.id ?? '', idsOf(members)));
    }
  }

  async #run(change: () => Promise<void>) {
    try {
      await change();
      this.#table.clearRowSelection();
      await this.#table.reload();
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }
}

/** A text filter's text; not set: `''`. */
const textOf = (value: unknown): string =>
  typeof value === 'object' && value !== null && 'text' in value && typeof value.text === 'string' ? value.text : '';

const idsOf = (members: readonly Member[]) => members.map(({ user_id }) => user_id);

/** A time as a day in the user's formats; none: a dash. */
function dayOf(time: string | null): string {
  return time === null ? '–' : new Date(time).toLocaleDateString(currentLocale(), { dateStyle: 'medium' });
}

/** A time as a day with its time of day; none: `missing`. */
function timeOf(time: string | null, missing = 'Unknown'): string {
  return time === null
    ? missing
    : new Date(time).toLocaleString(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' });
}

/** A member's picture, else the initials of their name. */
function pictureOf(member: Member): HTMLElement {
  const picture = member.picture
    ? Object.assign(document.createElement('img'), { src: member.picture, alt: '' })
    : Object.assign(document.createElement('span'), { textContent: initialsOf(member.name || member.email) });

  picture.style.cssText = 'display: inline-grid; flex: none; place-items: center; width: 1.75em; height: 1.75em;'
    + ' border-radius: 50%; object-fit: cover; font-size: 0.8em; font-weight: 600;'
    + ' background: color-mix(in srgb, currentcolor 12%, transparent)';

  return picture;
}

/** Who a member is, to read in their edit form: the picture, the name and the email address, the account's own. */
function profileOf(member: Member): Node {
  const profile = document.createElement('div');
  const texts = document.createElement('div');
  const picture = pictureOf(member);

  profile.style.cssText = 'display: flex; align-items: center; gap: 0.75em';
  picture.style.fontSize = '1.4em';
  texts.style.cssText = 'display: grid; min-width: 0';
  texts.append(
    Object.assign(document.createElement('ui-text'), { textContent: member.name || member.email }),
    Object.assign(document.createElement('ui-text'), { textContent: member.email, size: 'small' }),
  );
  (texts.firstElementChild as HTMLElement).style.fontWeight = '600';
  (texts.lastElementChild as HTMLElement).style.opacity = '0.7';
  profile.append(picture, texts);

  return profile;
}

/** A member's picture before the name; the name of a member opens their edit form (`edit`). */
function personOf(member: Member, edit: () => void): Node {
  const name = member.name || member.email;
  const person = document.createElement('span');
  const picture = pictureOf(member);
  const label = member.removed
    ? name
    : Object.assign(document.createElement('ui-button'), { type: 'button', variant: 'link', textContent: name });

  if (typeof label !== 'string') {
    label.addEventListener('click', edit);
  }

  person.style.cssText = `display: inline-flex; align-items: center; gap: 0.625em; white-space: nowrap; ${
    member.removed ? 'opacity: 0.6' : ''
  }`;

  person.append(picture, label);

  return person;
}

function initialsOf(name: string): string {
  const words = name.split(/[\s.@_-]+/).filter(Boolean);

  return ((words[0]?.[0] ?? '') + (words.length > 1 ? (words.at(-1)?.[0] ?? '') : '')).toUpperCase();
}

/** A member's role as a badge: an administrator's stands out, a former member's is only a frame. */
function roleOf(member: Member): Node {
  return Object.assign(document.createElement('ui-badge'), {
    textContent: member.removed ? 'Former member' : roleNames[member.role],
    tone: !member.removed && member.role === 'admin' ? 'info' : 'neutral',
    appearance: member.removed ? 'outlined' : 'tinted',
  });
}

/** Names as a row of badges; none: nothing. */
function badgesOf(names: readonly string[]): Node | string {
  if (names.length === 0) {
    return '';
  }

  const row = document.createElement('span');

  row.style.cssText = 'display: inline-flex; flex-wrap: wrap; gap: 0.25em';
  row.append(
    ...names.map((name) =>
      Object.assign(document.createElement('ui-badge'), { textContent: name, appearance: 'outlined' })
    ),
  );

  return row;
}

customElements.define('desk-members-page', DeskMembersPage);
