import { icon } from '../../kit/core/icon.js';
import type { LocaleFormatter } from '../../kit/index.js';

export { appIcons, formatSize, iconImages, pageSizeOptions };

// What the pages share: the size of a file, the page sizes and the icons.

// The page sizes of the paged tables (not the agenda and the sections, which show one page).
const pageSizeOptions = [10, 25, 50] as const;

const sizeUnits = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

// A size with the unit that fits (1 kB = 1024 bytes), like the file upload shows it.
function formatSize(format: LocaleFormatter, bytes: number): string {
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < sizeUnits.length - 1) {
    value /= 1024;
    unit++;
  }

  return format.number(value, {
    style: 'unit',
    unit: sizeUnits[unit] ?? 'byte',
    unitDisplay: 'short',
    maximumFractionDigits: unit === 0 ? 0 : 1,
  });
}

// Tabler's icons (MIT), each as the paths of its SVG (24 by 24).
const iconPaths = {
  app: [
    'M3 4l18 0',
    'M4 4v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-10',
    'M12 16l0 4',
    'M9 20l6 0',
    'M8 12l3 -3l2 2l3 -3',
  ],
  overview: [
    'M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1',
    'M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1',
    'M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1',
    'M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1',
  ],
  boards: [
    'M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z',
    'M4 9h8',
    'M12 15h8',
    'M12 4v16',
  ],
  meetings: [
    'M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12z',
    'M16 3v4',
    'M8 3v4',
    'M4 11h16',
  ],
  members: [
    'M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
    'M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2',
    'M16 3.13a4 4 0 0 1 0 7.75',
    'M21 21v-2a4 4 0 0 0 -3 -3.85',
  ],
  organizations: [
    'M3 21l18 0',
    'M9 8l1 0',
    'M9 12l1 0',
    'M9 16l1 0',
    'M14 8l1 0',
    'M14 12l1 0',
    'M14 16l1 0',
    'M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16',
  ],
  minutes: [
    'M5 3m0 2a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2z',
    'M9 7l6 0',
    'M9 11l6 0',
    'M9 15l4 0',
  ],
  section: [
    'M4 8m0 1a1 1 0 0 1 1 -1h14a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-14a1 1 0 0 1 -1 -1z',
    'M4 4h.01',
    'M8 4h.01',
    'M12 4h.01',
    'M16 4h.01',
    'M20 4h.01',
    'M4 20h.01',
    'M8 20h.01',
    'M12 20h.01',
    'M16 20h.01',
    'M20 20h.01',
  ],
  edit: ['M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4', 'M13.5 6.5l4 4'],
  remove: [
    'M4 7l16 0',
    'M10 11l0 6',
    'M14 11l0 6',
    'M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12',
    'M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3',
  ],
  upload: ['M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2', 'M7 9l5 -5l5 5', 'M12 4l0 12'],
  settings: [
    'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37c1 .608 2.296.07 2.572-1.065',
    'M9 12a3 3 0 1 0 6 0a3 3 0 0 0-6 0',
  ],
  external: ['M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6', 'M11 13l9 -9', 'M15 4h5v5'],
} as const;

type IconName = keyof typeof iconPaths;

type AppIconProps = {
  name: IconName;
  /** As large as its place (the app frame's icon), not as its text. */
  fill?: boolean;
};

// An icon in the current text color, as high as its text.
function AppIcon({ name, fill = false }: AppIconProps) {
  return (
    <svg
      className="board-manager__icon"
      data-fill={fill ? '' : undefined}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {iconPaths[name].map((path) => <path key={path} d={path} />)}
    </svg>
  );
}

const names = Object.keys(iconPaths) as IconName[];

// The icons of the app as content (a tab, a table's action, a card).
const appIcons = Object.fromEntries(
  names.map((name) => [name, <AppIcon name={name} fill={name === 'app'} />]),
) as Record<IconName, React.ReactElement>;

// The same icons as CSS images, drawn as masks: the app frame's modules, the tables' actions.
const iconImages = Object.fromEntries(
  names.map((name) => [name, icon(iconPaths[name].map((path) => `<path d='${path}'/>`).join(''))]),
) as Record<IconName, string>;
