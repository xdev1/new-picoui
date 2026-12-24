import type { AppManifest } from 'app-api';

export { manifest };

// Apart from the app, so the shell shows its card without loading it.
const manifest = {
  id: 'settings',
  title: { en: 'Settings', de: 'Einstellungen' },
  description: {
    en: 'You, the look, and your settings of the apps',
    de: 'Du, das Aussehen und deine Einstellungen der Apps',
  },
  icon: new URL('./icon.svg', import.meta.url).href,
} as const satisfies AppManifest;
