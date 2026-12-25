import { html, LitElement } from 'lit';

import type { TableController } from 'picoui';
import { createDataTableController, DialogsController, singleRowAction } from 'picoui';
import 'picoui/autocomplete-field';
import 'picoui/button';
import 'picoui/data-table';
import 'picoui/page-header';
import 'picoui/text-field';

import { messageOf } from './apps.js';
import { pageStyles } from './page-styles.js';
import { settingsIcons } from './settings-icons.js';
import type { Group, Tenant } from './tenants.js';
import {
  addGroupMembers,
  createGroup,
  deleteGroup,
  findGroups,
  findMembers,
  removeGroupMember,
  renameGroup,
} from './tenants.js';

/** How many of a group's members its dialog lists at a time. */
const MEMBERS_PAGE = 25;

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

  // Paged, searched and sorted by the database: a workspace may have many groups.
  readonly #table: TableController<Group> = createDataTableController<Group>({
    source: async ({ search, sort, page, pageSize }) => {
      const { tenant } = this;

      if (!tenant) {
        return { rows: [], total: 0 };
      }

      return findGroups(tenant.id, {
        query: search,
        sort: sort?.key === 'size' ? 'size' : 'name',
        descending: sort?.direction === 'desc',
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
    },
    rowKey: 'id',
    defaultSort: { key: 'name', direction: 'asc' },
    columns: [
      { key: 'name', sortable: true },
      {
        key: 'size',
        width: '8em',
        sortable: true,
        render: (group) => (group.size === 1 ? '1 member' : `${group.size.toLocaleString()} members`),
      },
      {
        key: 'firstMembers',
        header: 'Members',
        width: 3,
        render: ({ firstMembers, size }) =>
          firstMembers.join(', ')
          + (size > firstMembers.length ? ` and ${(size - firstMembers.length).toLocaleString()} more` : ''),
      },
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

  /**
   * A group's members: listed a page at a time, found by a text, each to take out at once; others are found by
   * typing and put in with "Add".
   */
  async #setMembers(group: Group) {
    const tenant = this.tenant?.id ?? '';
    const added = document.createElement('ui-autocomplete-field');
    const filter = document.createElement('ui-text-field');
    const list = document.createElement('div');
    const more = Object.assign(document.createElement('ui-button'), { type: 'button', variant: 'link' });
    const content = document.createElement('div');
    let shown = 0;
    let changed = false;
    let asked = 0;

    Object.assign(added, {
      label: 'Add members',
      description: 'Type a name or an email address.',
      multiple: true,
      load: async (query: string) =>
        (await findMembers(tenant, { query, outsideGroup: group.id, take: 20 })).rows.map((
          { user_id, name, email },
        ) => ({
          value: user_id,
          label: name || email,
          description: email,
        })),
    });

    Object.assign(filter, { label: 'In the group', placeholder: 'Find a member', clearable: true });
    content.style.cssText = 'display: grid; gap: 1em';
    list.style.cssText = 'display: grid; gap: 0.25em';
    more.style.justifySelf = 'start';

    const show = async (further: boolean) => {
      const request = ++asked;

      try {
        const { rows, total } = await findMembers(tenant, {
          query: filter.value,
          inGroup: group.id,
          skip: further ? shown : 0,
          take: MEMBERS_PAGE,
        });

        // A newer text was typed meanwhile.
        if (request !== asked) {
          return;
        }

        if (!further) {
          list.replaceChildren();
          shown = 0;
        }

        more.remove();
        shown += rows.length;

        for (const member of rows) {
          const row = document.createElement('div');
          const name = document.createElement('span');

          const remove = Object.assign(document.createElement('ui-button'), {
            type: 'button',
            variant: 'subtle',
            size: 'small',
            ariaLabel: `Remove ${member.name || member.email} from the group`,
          });

          const icon = document.createElement('span');

          icon.style.cssText = `display: block; width: 1.1em; height: 1.1em; background: currentcolor;`
            + ` mask: ${settingsIcons.uninstall} center / contain no-repeat`;

          remove.append(icon);
          row.style.cssText = 'display: flex; align-items: center; gap: 0.625em';
          name.style.cssText =
            'flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap';
          name.textContent = member.name ? `${member.name} · ${member.email}` : member.email;

          remove.addEventListener('click', async () => {
            try {
              await removeGroupMember(group.id, member.user_id);
              changed = true;
              shown -= 1;
              row.remove();
            } catch (error) {
              void this.#dialogs.error({ content: messageOf(error) });
            }
          });

          row.append(name, remove);
          list.append(row);
        }

        if (shown === 0) {
          list.textContent = filter.value.trim() === '' ? 'Nobody is in this group yet.' : 'Nobody found.';
        } else if (shown < total && rows.length > 0) {
          more.textContent = `Show more (${(total - shown).toLocaleString()})`;
          list.append(more);
        }
      } catch (error) {
        void this.#dialogs.error({ content: messageOf(error) });
      }
    };

    let waiting: ReturnType<typeof setTimeout> | undefined;

    filter.addEventListener('input', () => {
      clearTimeout(waiting);
      waiting = setTimeout(() => void show(false), 250);
    });

    more.addEventListener('click', () => void show(true));
    content.append(added, filter, list);
    await show(false);

    const answer = await this.#dialogs.form({
      title: `Members of "${group.name}"`,
      content,
      buttons: { confirm: 'Add', cancel: 'Close' },
    });

    clearTimeout(waiting);

    if (!answer.canceled && added.values.length > 0) {
      await this.#run(() => addGroupMembers(tenant, group.id, added.values));
    } else if (changed) {
      await this.#run(async () => {});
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
