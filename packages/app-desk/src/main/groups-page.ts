import { html, LitElement } from 'lit';

import type { TableController } from 'picoui';
import { createDataTableController, DialogsController, localPage, singleRowAction } from 'picoui';
import 'picoui/button';
import 'picoui/checkbox-group';
import 'picoui/data-table';
import 'picoui/page-header';

import { messageOf } from './apps.js';
import { pageStyles } from './page-styles.js';
import type { Group, Member, Tenant } from './tenants.js';
import { createGroup, deleteGroup, loadGroups, loadMembers, renameGroup, setGroupMembers } from './tenants.js';

/**
 * A tenant's groups, for its administrators: to make one, to rename it, to say who is in it, to delete it. Fires
 * `desk-change`.
 */
class DeskGroupsPage extends LitElement {
  static override properties = {
    tenant: { attribute: false },
  };

  static override styles = pageStyles;

  declare tenant: Tenant | null;

  readonly #dialogs = new DialogsController(this);

  /** The tenant's members of the last load, without the former ones. */
  #members: readonly Member[] = [];

  readonly #table: TableController<Group> = createDataTableController<Group>({
    source: async (query) => {
      const { tenant } = this;

      if (!tenant) {
        return { rows: [], total: 0 };
      }

      const [rows, members] = await Promise.all([loadGroups(tenant.id), loadMembers(tenant.id)]);

      this.#members = members.filter(({ removed }) => !removed);

      return localPage(rows, query, {
        search: ['name'],
        sortValue: { name: (group) => group.name.toLowerCase(), id: (group) => group.members.length },
      });
    },
    rowKey: 'id',
    defaultSort: { key: 'name', direction: 'asc' },
    columns: [
      { key: 'name', sortable: true },
      {
        key: 'id',
        header: 'Size',
        width: '8em',
        sortable: true,
        render: (group) => (group.members.length === 1 ? '1 member' : `${group.members.length} members`),
      },
      { key: 'members', width: 3, render: (group) => this.#namesOf(group).join(', ') },
    ],
    actions: [
      singleRowAction<Group>('members', (group) => this.#setMembers(group), { label: 'Members', default: true }),
      singleRowAction<Group>('rename', (group) => this.#rename(group), { label: 'Rename' }),
      singleRowAction<Group>('delete', (group) => this.#delete(group), { label: 'Delete', danger: true }),
    ],
    empty: 'No groups yet. An app can be only for chosen groups.',
  });

  constructor() {
    super();

    this.tenant = null;
  }

  override render() {
    return html`
      <ui-page-header
        heading="Groups"
        subheading=${`Members of ${this.tenant?.name ?? 'this workspace'} who use the same apps.`}
      >
        <ui-button slot="actions" type="button" variant="primary" @click=${this.#create}>New group</ui-button>
      </ui-page-header>

      <ui-data-table .controller=${this.#table} searchable show-total></ui-data-table>
    `;
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('tenant') && changed.get('tenant') !== undefined) {
      void this.#table.reload();
    }
  }

  #namesOf(group: Group): string[] {
    return this.#members.filter(({ user_id }) => group.members.includes(user_id)).map(({ name, email }) =>
      name || email
    );
  }

  async #create() {
    const answer = await this.#dialogs.prompt({
      title: 'New group',
      label: 'Name',
      required: true,
      buttons: { confirm: 'Create' },
    });

    if (!answer.canceled) {
      await this.#run(() => createGroup(this.tenant?.id ?? '', answer.value));
    }
  }

  async #rename(group: Group) {
    const answer = await this.#dialogs.prompt({
      title: 'Rename group',
      label: 'Name',
      value: group.name,
      required: true,
      buttons: { confirm: 'Rename' },
    });

    if (!answer.canceled) {
      await this.#run(() => renameGroup(group.id, answer.value));
    }
  }

  async #setMembers(group: Group) {
    const members = document.createElement('ui-checkbox-group');

    Object.assign(members, {
      label: 'Members',
      options: this.#members.map(({ user_id, name, email }) => ({
        value: user_id,
        label: name || email,
        description: email,
      })),
      values: group.members,
    });

    const answer = await this.#dialogs.form({
      title: `Members of "${group.name}"`,
      content: members,
      buttons: { confirm: 'Save' },
    });

    if (!answer.canceled) {
      await this.#run(() => setGroupMembers(this.tenant?.id ?? '', group, members.values));
    }
  }

  async #delete(group: Group) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Delete the group "${group.name}"? An app that is only for it stays closed to the other members.`,
      buttons: { confirm: 'Delete' },
    });

    if (!answer.canceled) {
      await this.#run(() => deleteGroup(group.id));
    }
  }

  async #run(change: () => Promise<void>) {
    try {
      await change();
      await this.#table.reload();
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }
}

customElements.define('desk-groups-page', DeskGroupsPage);
