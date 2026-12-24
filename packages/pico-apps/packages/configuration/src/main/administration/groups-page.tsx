import { useMemo, useState } from 'react';

import type { FormDialogData } from 'picoui/react';
import {
  Badge,
  Button,
  Cluster,
  ComboField,
  DataTable,
  FormLayout,
  localPage,
  singleRowAction,
  TextField,
  useDataTableController,
} from 'picoui/react';

import { icons } from '../frame/icons.js';
import { Page } from '../frame/page.js';
import type { AdministrationHost } from '../host.js';
import type { AdministeredUser, GroupChanges, UserGroup } from './api.js';
import { createDirectoryClient } from './directory-client.js';
import { useChanges } from './use-changes.js';

export { GroupsPage };

type GroupsPageProps = {
  host: AdministrationHost;
};

type GroupRow = UserGroup & {
  readonly memberCount: number;
};

function GroupsPage({ host }: GroupsPageProps) {
  const client = useMemo(() => createDirectoryClient(host), [host]);

  const controller = useDataTableController<GroupRow>({
    source: async (query, signal) => {
      const { groups } = await client.load(signal);
      const rows = groups.map((group) => ({ ...group, memberCount: group.members.length }));

      return localPage(rows, query, { search: ['name', 'description'] });
    },
    columns: [
      {
        key: 'name',
        width: 2,
        sortable: true,
        render: ({ name, isBuiltIn }) => (
          <Cluster gap="small">
            {name}
            {isBuiltIn && <Badge>Built in</Badge>}
          </Cluster>
        ),
      },
      { key: 'description', width: 3 },
      { key: 'memberCount', header: 'Members', sortable: true },
    ],
    actions: [
      singleRowAction('edit', (group: GroupRow) => edit(group), {
        icon: icons.edit,
        tip: 'Edit',
        default: true,
      }),
      singleRowAction('delete', (group: GroupRow) => removeGroup(group), {
        icon: icons.trash,
        tip: 'Delete',
        danger: true,
        visible: ({ isBuiltIn }) => !isBuiltIn,
      }),
    ],
  });

  const { edit: editIn, remove } = useChanges(() => controller.reload());

  const edit = (group?: UserGroup) =>
    editIn({
      title: group === undefined ? 'New group' : group.name,
      loadFields: async () => <GroupFields group={group} users={(await client.load()).users} />,
      confirm: group === undefined ? 'Create' : 'Save',
      save: (data) => client.saveGroup(group?.id, changesOf(data, group?.isBuiltIn ?? false)),
    });

  const removeGroup = ({ id, name }: UserGroup) =>
    remove({
      title: `Delete ${name}?`,
      text: 'Its members stay as users.',
      remove: () => client.deleteGroup(id),
    });

  return (
    <Page
      heading="Groups"
      subheading="Who belongs together"
      actions={<Button variant="primary" onClick={() => edit()}>New group</Button>}
      isWide
    >
      <DataTable controller={controller} searchable />
    </Page>
  );
}

type GroupFieldsProps = {
  group: UserGroup | undefined;
  users: readonly AdministeredUser[];
};

function GroupFields({ group, users }: GroupFieldsProps) {
  const [members, setMembers] = useState(group?.members ?? []);
  const isBuiltIn = group?.isBuiltIn ?? false;

  return (
    <FormLayout>
      <TextField
        name="name"
        label="Name"
        defaultValue={group?.name ?? ''}
        maxLength={200}
        disabled={isBuiltIn}
        required
      />
      <TextField
        name="description"
        label="Description"
        defaultValue={group?.description ?? ''}
        maxLength={500}
        disabled={isBuiltIn}
      />
      <ComboField
        name="members"
        label="Members"
        options={users.map(({ id, name, login }) => ({ value: id, label: name, description: login }))}
        values={members}
        onChange={setMembers}
        multiple
      />
    </FormLayout>
  );
}

const changesOf = (data: FormDialogData, isBuiltIn: boolean): GroupChanges => ({
  ...(isBuiltIn ? {} : { name: data.string('name', ''), description: data.string('description', '') }),
  members: data.strings('members'),
});
