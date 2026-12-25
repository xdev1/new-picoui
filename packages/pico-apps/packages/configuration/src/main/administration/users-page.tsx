import { useMemo, useState } from 'react';

import type { FormDialogData } from 'picoui/react';
import {
  Badge,
  Button,
  ComboField,
  DataTable,
  EmailField,
  FormLayout,
  localPage,
  PasswordField,
  singleRowAction,
  TextField,
  useDataTableController,
} from 'picoui/react';

import { icons } from '../frame/icons.js';
import { Page } from '../frame/page.js';
import type { AdministrationHost } from '../host.js';
import type { AdministeredUser, UserChanges, UserGroup } from './api.js';
import { MIN_PASSWORD_LENGTH } from './api.js';
import { createDirectoryClient } from './directory-client.js';
import { useChanges } from './use-changes.js';

export { UsersPage };

type UsersPageProps = {
  host: AdministrationHost;
};

type UserRow = AdministeredUser & {
  readonly groupNames: string;
};

function UsersPage({ host }: UsersPageProps) {
  const client = useMemo(() => createDirectoryClient(host), [host]);

  const controller = useDataTableController<UserRow>({
    source: async (query, signal) => {
      const { users, groups } = await client.load(signal);

      const rows = users.map((user) => ({
        ...user,
        groupNames: groups.filter(({ id }) => user.groups.includes(id)).map(({ name }) => name).join(', '),
      }));

      return localPage(rows, query, { search: ['name', 'login', 'email', 'groupNames'] });
    },
    columns: [
      { key: 'name', width: 1.8, sortable: true },
      { key: 'login', header: 'User name', width: 1.5, sortable: true },
      { key: 'email', width: 2, sortable: true },
      { key: 'groupNames', header: 'Groups', width: 1.8 },
      {
        key: 'lastSignIn',
        header: 'Last sign-in',
        width: 1.6,
        sortable: true,
        render: ({ lastSignIn }) => lastSignIn === null ? 'Never' : dateText(host.locale, lastSignIn),
      },
      {
        key: 'isLocked',
        header: 'Status',
        render: ({ isLocked }) => (
          <Badge tone={isLocked ? 'neutral' : 'success'} appearance="dot">{isLocked ? 'Locked' : 'Active'}</Badge>
        ),
      },
    ],
    actions: [
      singleRowAction('edit', (user: UserRow) => edit(user), {
        icon: icons.edit,
        tip: 'Edit',
        default: true,
      }),
      {
        type: 'menu',
        key: 'more',
        icon: icons.dots,
        tip: 'More',
        chevron: false,
        actions: [
          singleRowAction('lock', ({ id }: UserRow) => run(() => client.saveUser(id, { isLocked: true })), {
            label: 'Lock',
            visible: ({ isLocked }) => !isLocked,
          }),
          singleRowAction('unlock', ({ id }: UserRow) => run(() => client.saveUser(id, { isLocked: false })), {
            label: 'Unlock',
            visible: ({ isLocked }) => isLocked,
          }),
          { type: 'separator' },
          singleRowAction('delete', (user: UserRow) => removeUser(user), {
            label: 'Delete',
            danger: true,
          }),
        ],
      },
    ],
  });

  const { run, edit: editIn, remove } = useChanges(host, () => controller.reload());

  const edit = (user?: AdministeredUser) =>
    editIn({
      title: user === undefined ? 'New user' : user.name,
      loadFields: async () => <UserFields user={user} groups={(await client.load()).groups} />,
      confirm: user === undefined ? 'Create' : 'Save',
      save: (data) => client.saveUser(user?.id, changesOf(data)),
    });

  const removeUser = ({ id, name }: AdministeredUser) =>
    remove({
      title: `Delete ${name}?`,
      text: 'Everything they have in the apps is deleted too. To keep it, lock the user.',
      remove: () => client.deleteUser(id),
    });

  return (
    <Page
      heading="All users"
      subheading="Who may sign in, and their groups"
      actions={<Button variant="primary" onClick={() => edit()}>New user</Button>}
      isWide
    >
      <DataTable controller={controller} searchable />
    </Page>
  );
}

type UserFieldsProps = {
  user: AdministeredUser | undefined;
  groups: readonly UserGroup[];
};

function UserFields({ user, groups }: UserFieldsProps) {
  const [groupIds, setGroupIds] = useState(user?.groups ?? []);

  return (
    <FormLayout>
      <TextField name="name" label="Name" defaultValue={user?.name ?? ''} maxLength={200} required />
      <TextField name="login" label="User name" defaultValue={user?.login ?? ''} maxLength={100} required />
      <EmailField name="email" label="Email" defaultValue={user?.email ?? ''} maxLength={254} />
      <PasswordField
        name="password"
        label={user === undefined ? 'Password' : 'New password'}
        description={user === undefined ? '' : 'Left empty, it stays. A new one signs the user out everywhere.'}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        required={user === undefined}
      />
      <ComboField
        name="groups"
        label="Groups"
        options={groups.map(({ id, name }) => ({ value: id, label: name }))}
        values={groupIds}
        onChange={setGroupIds}
        multiple
      />
    </FormLayout>
  );
}

function changesOf(data: FormDialogData): UserChanges {
  const password = data.string('password', '');

  return {
    name: data.string('name', ''),
    login: data.string('login', ''),
    email: data.string('email', ''),
    groups: data.strings('groups'),
    ...(password === '' ? {} : { password }),
  };
}

const dateText = (locale: string, date: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(date));
