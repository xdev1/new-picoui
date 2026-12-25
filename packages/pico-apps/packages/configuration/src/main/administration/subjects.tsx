import { icons } from '../frame/icons.js';
import type { Subject } from '../frame/subjects.js';
import { textIn } from '../frame/text-in.js';
import type { AdministrationHost } from '../host.js';
import { AppPage } from './app-page.js';
import { GroupsPage } from './groups-page.js';
import { sections } from './manifest.js';
import { SignInPage } from './sign-in-page.js';
import { ServerPage, StoragePage } from './system-pages.js';
import { UsersPage } from './users-page.js';

export { subjectsOf };

const subjectsOf = (host: AdministrationHost): readonly Subject[] => [
  {
    id: 'users',
    label: sections.users.title.en,
    icon: sections.users.icon,
    entries: [
      {
        id: 'all',
        label: 'All users',
        icon: icons.users,
        keywords: 'new administrator locked email',
        page: <UsersPage host={host} />,
      },
      {
        id: 'groups',
        label: 'Groups',
        icon: icons.groups,
        keywords: 'new members administrators permissions rights',
        page: <GroupsPage host={host} />,
      },
      {
        id: 'sign-in',
        label: 'Sign-in',
        icon: icons.signIn,
        keywords: 'session length shortest password change name',
        page: <SignInPage />,
      },
    ],
  },
  {
    id: 'apps',
    label: sections.apps.title.en,
    icon: sections.apps.icon,
    entries: host.apps.map((app) => ({
      id: app.id,
      label: textIn(host.locale, app.title),
      keywords: `${textIn(host.locale, app.description)} address access only for groups`,
      icon: `url(${JSON.stringify(app.icon)})`,
      group: app.isBuiltIn ? 'Built in' : 'Installed',
      page: <AppPage app={app} host={host} />,
    })),
  },
  {
    id: 'system',
    label: sections.system.title.en,
    icon: sections.system.icon,
    entries: [
      {
        id: 'server',
        label: 'Server',
        icon: icons.system,
        keywords: 'version address running since',
        page: <ServerPage />,
      },
      {
        id: 'storage',
        label: 'Storage',
        icon: icons.storage,
        keywords: 'disk space',
        page: <StoragePage />,
      },
    ],
  },
];
