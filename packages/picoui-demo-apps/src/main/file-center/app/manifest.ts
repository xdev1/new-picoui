import type { AppManifest } from 'app-api';

export { manifest };

// Apart from the app, so the shell shows its card without loading it. The app itself is English only.
const manifest = {
  id: 'file-center',
  title: { en: 'File center', de: 'Dateien' },
  description: {
    en: 'Storages, folders and files, favorites, a trash',
    de: 'Speicher, Ordner und Dateien, Favoriten, ein Papierkorb',
  },
  icon: new URL('./icon.svg', import.meta.url).href,
} as const satisfies AppManifest;
