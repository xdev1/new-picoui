import { html, LitElement } from 'lit';

import type { TableController } from 'picoui';
import { createDataTableController, DialogsController, localPage, selectFilter, singleRowAction } from 'picoui';
import 'picoui/badge';
import 'picoui/button';
import 'picoui/data-table';
import 'picoui/page-header';

import { messageOf } from './apps.js';
import { pageStyles } from './page-styles.js';
import type { Group, Member, Tenant } from './tenants.js';
import { addMember, loadGroups, loadMembers, removeMember, setRole } from './tenants.js';

const roleNames = { admin: 'Administrator', member: 'Member' } as const;

/**
 * A tenant's members, for its administrators: to add one by their email address, to change a role, to remove one.
 * A removed one stays in the list as a former member, to add again.
 */
class DeskMembersPage extends LitElement {
  static override properties = {
    tenant: { attribute: false },
    userId: { attribute: false },
  };

  static override styles = pageStyles;

  declare tenant: Tenant | null;
  /** The signed-in user, who cannot change or remove their own membership: a tenant keeps an administrator. */
  declare userId: string;

  readonly #dialogs = new DialogsController(this);

  /** The tenant's groups of the last load. */
  #groups: readonly Group[] = [];

  readonly #table: TableController<Member> = createDataTableController<Member>({
    source: async (query) => {
      const [rows, groups] = this.tenant
        ? await Promise.all([loadMembers(this.tenant.id), loadGroups(this.tenant.id)])
        : [[], []];

      this.#groups = groups;

      // The groups of the tenant are the options of their filter.
      this.#table.update({ filters: this.#filters() });

      return localPage(rows, query, {
        search: ['name', 'email'],
        filters: {
          role: (member, value) => !value || statusOf(member) === value,
          group: (member, value) =>
            !value || groups.some(({ id, members }) => id === value && members.includes(member.user_id)),
        },
        sortValue: {
          name: (member) => (member.name || member.email).toLowerCase(),
          role: (member) => ['admin', 'member', 'former'].indexOf(statusOf(member)),
        },
      });
    },
    rowKey: 'user_id',
    columns: [
      { key: 'name', width: 2, sortable: true, render: (member) => personOf(member) },
      { key: 'email', width: 3, sortable: true },
      { key: 'role', width: '10em', sortable: true, render: (member) => roleOf(member) },
      {
        key: 'user_id',
        header: 'Groups',
        width: 2,
        hideable: true,
        render: (member) =>
          badgesOf(this.#groups.filter(({ members }) => members.includes(member.user_id)).map(({ name }) => name)),
      },
    ],
    filters: this.#filters(),
    defaultSort: { key: 'name', direction: 'asc' },
    actions: [
      singleRowAction<Member>('promote', (member) => this.#setRole(member, 'admin'), {
        label: 'Make administrator',
        visible: (member) => !member.removed && member.role === 'member',
      }),
      singleRowAction<Member>('demote', (member) => this.#setRole(member, 'member'), {
        label: 'Make member',
        visible: (member) => !member.removed && member.role === 'admin' && member.user_id !== this.userId,
      }),
      singleRowAction<Member>('remove', (member) => this.#remove(member), {
        label: 'Remove',
        danger: true,
        visible: (member) => !member.removed && member.user_id !== this.userId,
      }),
      singleRowAction<Member>(
        'add-again',
        (member) => this.#run(() => addMember(this.tenant?.id ?? '', member.email)),
        {
          label: 'Add again',
          visible: (member) => member.removed,
        },
      ),
    ],
  });

  constructor() {
    super();

    this.tenant = null;
    this.userId = '';
  }

  override render() {
    return html`
      <ui-page-header heading="Members" subheading=${`Who works in ${this.tenant?.name ?? 'this workspace'}.`}>
        <ui-button slot="actions" type="button" variant="primary" @click=${this.#add}>Add member</ui-button>
      </ui-page-header>

      <ui-data-table .controller=${this.#table} searchable reloadable show-total></ui-data-table>
    `;
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('tenant') && changed.get('tenant') !== undefined) {
      void this.#table.reload();
    }
  }

  #filters() {
    return {
      role: {
        label: 'Role',
        filter: selectFilter({
          options: [
            { value: 'admin', label: 'Administrator' },
            { value: 'member', label: 'Member' },
            { value: 'former', label: 'Former member' },
          ],
        }),
      },
      group: {
        label: 'Group',
        filter: selectFilter({ options: this.#groups.map(({ id, name }) => ({ value: id, label: name })) }),
      },
    };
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

  async #setRole(member: Member, role: Member['role']) {
    await this.#run(() => setRole(this.tenant?.id ?? '', member.user_id, role));
  }

  async #remove(member: Member) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Remove ${member.name || member.email} from this workspace? What they wrote keeps their name.`,
      buttons: { confirm: 'Remove' },
    });

    if (!answer.canceled) {
      await this.#run(() => removeMember(this.tenant?.id ?? '', member.user_id));
    }
  }

  async #run(change: () => Promise<void>) {
    try {
      await change();
      await this.#table.reload();
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }
}

/** What a member is in the tenant. */
function statusOf(member: Member): 'admin' | 'member' | 'former' {
  return member.removed ? 'former' : member.role;
}

/** A member's picture, else the initials of their name, before the name. */
function personOf(member: Member): Node {
  const name = member.name || member.email;
  const person = document.createElement('span');
  const picture = member.picture
    ? Object.assign(document.createElement('img'), { src: member.picture, alt: '' })
    : Object.assign(document.createElement('span'), { textContent: initialsOf(name) });

  person.style.cssText = `display: inline-flex; align-items: center; gap: 0.625em; ${
    member.removed ? 'opacity: 0.6' : ''
  }`;

  picture.style.cssText = 'display: inline-grid; flex: none; place-items: center; width: 1.75em; height: 1.75em;'
    + ' border-radius: 50%; object-fit: cover; font-size: 0.8em; font-weight: 600;'
    + ' background: color-mix(in srgb, currentcolor 12%, transparent)';

  person.append(picture, name);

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
