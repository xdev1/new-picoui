import type { AppManifest } from 'app-api';

export { manifest };

// Apart from the app, so the shell shows its card without loading it.
const manifest = {
  id: 'notes',
  title: { en: 'Notes', de: 'Notizen' },
  description: { en: 'Short texts, saved as you type', de: 'Kurze Texte, beim Tippen gespeichert' },
  icon: new URL('./icon.svg', import.meta.url).href,
  permissions: [{ id: 'create', label: { en: 'Create notes', de: 'Notizen anlegen' } }],
} as const satisfies AppManifest;
