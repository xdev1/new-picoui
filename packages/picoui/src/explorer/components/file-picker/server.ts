import type { FilePickerEntry, FilePickerFilter, FilePickerPlace, FilePickerService } from 'picoui';

export { createFileService, filters, places };

const DAY_MS = 24 * 60 * 60 * 1000;

const TICK_MS = 100;

const icon = (path: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><path d='${path}'/></svg>`,
    )
  }")`;

// The places of the made-up storage: two views over all of it, then its roots.
const places: readonly FilePickerPlace[] = [
  { id: 'recent', label: 'Recent', icon: icon('M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7M3 4v4h4') },
  { id: 'downloads', label: 'Downloads', icon: icon('M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 11l5 5 5-5M12 4v12') },
  {
    id: 'documents',
    label: 'Documents',
    icon: icon('M14 3v5h5M7 3h7l5 5v13H5V3zM9 13h6M9 17h6'),
    section: 'Storage',
  },
  {
    id: 'pictures',
    label: 'Pictures',
    icon: icon('M4 5h16v14H4zM4 15l4-4 5 5 3-3 4 4M14.5 9.5h.01'),
    section: 'Storage',
  },
  {
    id: 'shared',
    label: 'Shared with me',
    icon: icon('M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8M3 21a6 6 0 0 1 12 0M16 4a4 4 0 0 1 0 7.8M21 21a6 6 0 0 0-3-5.2'),
    section: 'Storage',
  },
];

const filters: readonly FilePickerFilter[] = [
  { label: 'All files', accept: '' },
  { label: 'Documents (PDF, Word, text)', accept: '.pdf, .docx, .txt' },
  { label: 'Spreadsheets', accept: '.xlsx, .csv' },
  { label: 'Images', accept: 'image/*' },
];

// A folder's content as names: one ending in "/" is a folder, with its own content after it.
type Content = readonly (string | readonly [string, Content])[];

const storage: Readonly<Record<string, Content>> = {
  downloads: ['Invoice 2026-118.pdf', 'Setup guide.pdf', 'Team photo.jpg', 'Export.csv'],
  documents: [
    ['Contracts', ['Contract draft.docx', 'Framework agreement.pdf', 'Terms and conditions.pdf']],
    ['Finance', [
      ['2025', ['Annual report 2025.pdf', 'Budget 2025.xlsx']],
      ['2026', ['Budget 2026.xlsx', 'Forecast.xlsx', 'Price list.xlsx']],
    ]],
    ['Meetings', ['Meeting minutes.pdf', 'Notes.txt', 'Roadmap.pptx']],
    'Travel policy.pdf',
    'Welcome.txt',
  ],
  pictures: [
    ['Events', ['Kickoff.jpg', 'Summer party.jpg', 'Workshop.png']],
    ['Products', ['Front.png', 'Side.png', 'Packaging.jpg']],
    'Architecture.png',
    'Logo.svg',
    'Team photo.jpg',
  ],
  shared: [['From Anna', ['Review.docx', 'Sketch.png']], 'Handbook.pdf'],
};

const pictureTypes: readonly string[] = ['jpg', 'png', 'svg'];

type StoredEntry = FilePickerEntry & { parent: string };

// The service of a made-up storage (the same on every load of the page): it answers after a delay, stops when the
// signal is aborted, and keeps the uploaded files and new folders until the page is loaded again.
function createFileService(): FilePickerService {
  const start = new Date(2026, 11, 20).getTime();
  const entries: StoredEntry[] = [];

  const add = (parent: string, content: Content) => {
    for (const item of content) {
      const index = entries.length + 1;
      const id = `entry-${index}`;
      const date = new Date(start - ((index * 37) % 400) * DAY_MS);

      if (typeof item === 'string') {
        const extension = item.slice(item.lastIndexOf('.') + 1);

        entries.push({
          id,
          parent,
          kind: 'file',
          name: item,
          size: ((index * 7919) % 900 + 12) * 1024,
          date,
          ...(pictureTypes.includes(extension) && { thumbnail: pictureOf(index) }),
        });
      } else {
        entries.push({ id, parent, kind: 'folder', name: item[0], date });
        add(id, item[1]);
      }
    }
  };

  for (const [place, content] of Object.entries(storage)) {
    add(place, content);
  }

  const without = ({ parent: _parent, ...entry }: StoredEntry): FilePickerEntry => entry;
  const files = () => entries.filter(({ kind }) => kind === 'file');

  // Whether an entry is in a folder, or in one below it.
  const isBelow = (entry: StoredEntry, folder: string): boolean => {
    const parent = entries.find(({ id }) => id === entry.parent);

    return entry.parent === folder || (parent !== undefined && isBelow(parent, folder));
  };

  return {
    list: async ({ place, folder, signal }) => {
      await sleep(250, signal);

      // A view over all of it: the files changed last.
      if (place === 'recent' && folder === null) {
        return files().toSorted((a, b) => b.date!.getTime() - a.date!.getTime()).slice(0, 12).map(without);
      }

      return entries.filter(({ parent }) => parent === (folder ?? place)).map(without);
    },
    search: async ({ place, folder, query, signal }) => {
      const words = query.toLowerCase().split(/\s+/);

      await sleep(250, signal);

      return entries
        .filter((entry) => place === 'recent' || isBelow(entry, folder ?? place))
        .filter(({ name }) => words.every((word) => name.toLowerCase().includes(word)))
        .map(without);
    },
    upload: async ({ place, folder, file, signal, onProgress }) => {
      for (let step = 1; step <= 10; step++) {
        await sleep(TICK_MS, signal);
        onProgress(step / 10);
      }

      const id = `entry-${entries.length + 1}`;
      const parent = folder ?? (place === 'recent' ? 'downloads' : place);

      entries.push({ id, parent, kind: 'file', name: file.name, size: file.size, date: new Date() });

      return id;
    },
    createFolder: async ({ place, folder, name }) => {
      const parent = folder ?? place;

      if (place === 'recent') {
        throw new Error('"Recent" has no folders of its own.');
      }

      if (entries.some((entry) => entry.parent === parent && entry.name.toLowerCase() === name.toLowerCase())) {
        throw new Error(`"${name}" exists already.`);
      }

      const id = `entry-${entries.length + 1}`;

      entries.push({ id, parent, kind: 'folder', name, date: new Date() });

      return id;
    },
  };
}

// A made-up picture: two colors by its number.
function pictureOf(index: number): string {
  const hue = (index * 47) % 360;

  return `data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 60'><rect width='80' height='60' fill='hsl(${hue} 60% 78%)'/><circle cx='58' cy='18' r='9' fill='hsl(${
        (hue + 40) % 360
      } 80% 90%)'/><path d='M0 60 26 28 44 46 56 36 80 60z' fill='hsl(${hue} 45% 48%)'/></svg>`,
    )
  }`;
}

function sleep(time: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, time);

    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });
}
