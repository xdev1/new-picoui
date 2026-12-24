import { icons } from '../frame/icons.js';
import type { Subject } from '../frame/subjects.js';
import { textIn } from '../frame/text-in.js';
import type { SettingsHost } from '../host.js';
import { AppPage } from './app-page.js';
import { LanguagePage, LookPage, StartPage } from './appearance-pages.js';
import { DevicesPage, PasswordPage, ProfilePage } from './personal-pages.js';

export { subjectsOf };

const subjectsOf = (host: SettingsHost): readonly Subject[] => [
  {
    id: 'personal',
    label: 'Personal',
    icon: icons.personal,
    entries: [
      {
        id: 'profile',
        label: 'Profile',
        icon: icons.personal,
        keywords: 'name email',
        page: <ProfilePage userName={host.user.name} />,
      },
      {
        id: 'password',
        label: 'Password',
        icon: icons.password,
        keywords: 'change',
        page: <PasswordPage />,
      },
      {
        id: 'devices',
        label: 'Devices',
        icon: icons.devices,
        keywords: 'signed in sessions sign out',
        page: <DevicesPage />,
      },
    ],
  },
  {
    id: 'appearance',
    label: 'Appearance',
    icon: icons.appearance,
    entries: [
      {
        id: 'look',
        label: 'Look',
        icon: icons.look,
        keywords: 'color scheme dark light accent theme',
        page: <LookPage host={host} />,
      },
      {
        id: 'language',
        label: 'Language',
        icon: icons.language,
        keywords: 'dates numbers',
        page: <LanguagePage host={host} />,
      },
      {
        id: 'start',
        label: 'Start',
        icon: icons.start,
        keywords: 'open with page',
        page: <StartPage />,
      },
    ],
  },
  {
    id: 'apps',
    label: 'Apps',
    icon: icons.apps,
    entries: host.apps.map((app) => ({
      id: app.id,
      label: textIn(host.locale, app.title),
      keywords: textIn(host.locale, app.description),
      icon: `url(${JSON.stringify(app.icon)})`,
      page: <AppPage app={app} host={host} />,
    })),
  },
];
