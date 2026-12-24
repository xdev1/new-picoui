import type { AppManifest } from 'app-api';

export { manifest };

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
