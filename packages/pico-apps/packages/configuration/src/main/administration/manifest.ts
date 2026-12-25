import type { AppManifest, AppText } from 'app-api';

import { icons } from '../frame/icons.js';

export { manifest, sections };

// Apart from the app, so the shell shows its card without loading it.
const manifest = {
  id: 'administration',
  title: { en: 'Administration', de: 'Verwaltung' },
  description: {
    en: 'The users, the groups, the apps and the server',
    de: 'Die Benutzer, die Gruppen, die Apps und der Server',
  },
  icon: new URL('./icon.svg', import.meta.url).href,
} as const satisfies AppManifest;

type Section = {
  readonly title: AppText;
  readonly description: AppText;
  /** A CSS image. */
  readonly icon: string;
};

// Its subjects by the first segment of their URLs (`/administration/users`), for the shell's menu.
const sections = {
  users: {
    title: { en: 'Users', de: 'Benutzer' },
    description: { en: 'Who may sign in, and their groups', de: 'Wer sich anmelden darf, und die Gruppen' },
    icon: icons.users,
  },
  apps: {
    title: { en: 'Apps', de: 'Apps' },
    description: { en: 'Which there are, and who may open them', de: 'Welche es gibt, und wer sie öffnen darf' },
    icon: icons.apps,
  },
  system: {
    title: { en: 'System', de: 'System' },
    description: { en: 'The server and its storage', de: 'Der Server und sein Speicher' },
    icon: icons.system,
  },
} as const satisfies Record<string, Section>;
