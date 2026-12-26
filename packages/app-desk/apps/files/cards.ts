import type { DashboardCard } from '../../src/main/apps.js';
import { filesOf } from './ports.js';

export { cards };

/** The kinds the card "Storage" sums the files by, each with the start of its media types. */
const kinds = [
  { label: 'Images', types: ['image/'] },
  { label: 'Documents', types: ['text/', 'application/pdf', 'application/vnd', 'application/msword'] },
  { label: 'Audio and video', types: ['audio/', 'video/'] },
] as const;

/** The cards of Files on a workspace's start page: of the workspace's own storage, not of its mount points. */
const cards: readonly DashboardCard[] = [
  {
    id: 'recent',
    title: 'Recent files',
    priority: 50,

    async load(host) {
      const { locale, timeZone } = host;
      const files = await (await filesOf(host)).recentFiles(5);

      const format = new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        ...(timeZone ? { timeZone } : {}),
      });

      return {
        kind: 'list',
        empty: 'No files yet.',
        items: files.map((file) => ({
          label: file.name,
          detail: file.uploader?.name ?? '',
          time: format.format(new Date(file.uploaded_at)),
        })),
      };
    },
  },
  {
    id: 'storage',
    title: 'Storage',
    priority: 30,

    async load(host) {
      const { locale } = host;
      const files = await (await filesOf(host)).sizes();

      const sizes = [...kinds.map(() => 0), 0];

      for (const file of files) {
        const kind = kinds.findIndex(({ types }) => types.some((type) => file.type.startsWith(type)));

        sizes[kind === -1 ? kinds.length : kind]! += file.size;
      }

      const total = sizes.reduce((sum, size) => sum + size, 0);

      return {
        kind: 'meters',
        items: [...kinds.map(({ label }) => label), 'Other'].map((label, index) => ({
          label,
          value: sizes[index] ?? 0,
          // A meter's `max` is above 0, also in an empty storage.
          max: total || 1,
          text: sizeText(sizes[index] ?? 0, locale),
        })),
      };
    },
  },
];

/** A number of bytes with its unit, by its magnitude (1 kB: 1024 bytes). */
function sizeText(bytes: number, locale: string): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  const step = Math.min(units.length - 1, bytes < 1 ? 0 : Math.floor(Math.log(bytes) / Math.log(1024)));

  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: units[step] ?? 'byte',
    unitDisplay: 'short',
    maximumFractionDigits: step === 0 ? 0 : 1,
  }).format(bytes / 1024 ** step);
}
