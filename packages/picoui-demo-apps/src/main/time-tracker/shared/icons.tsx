import type { ReactElement } from 'react';

import { icon } from '../../kit/core/icon.js';

export { appIcons, iconImages };

// Tabler's icons (MIT), each as the paths of its SVG (24 by 24): outlines, drawn with a stroke.
const iconPaths = {
  app: [
    'M5 13a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',
    'M14.5 10.5l-2.5 2.5',
    'M17 8l1 -1',
    'M14 3h-4',
  ],
  tracker: [
    'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0',
    'M12 7v5l3 3',
  ],
  timesheet: [
    'M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'M3 10h18',
    'M10 3v18',
  ],
  reports: [
    'M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6',
    'M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-10',
    'M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-14',
  ],
  play: [
    'M7 4v16l13 -8l-13 -8',
  ],
  stop: [
    'M5 7a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-10',
  ],
  billable: [
    'M17.2 7a6 7 0 1 0 0 10',
    'M13 10h-8',
    'M13 14h-8',
  ],
  previous: [
    'M15 6l-6 6l6 6',
  ],
  next: [
    'M9 6l6 6l-6 6',
  ],
  copy: [
    'M7 9a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-10',
    'M4 16a2 2 0 0 1 -1 -2v-9a2 2 0 0 1 2 -2h9a2 2 0 0 1 2 1',
  ],
  folder: [
    'M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2',
  ],
  plus: ['M12 5l0 14', 'M5 12l14 0'],
  download: [
    'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2',
    'M7 11l5 5l5 -5',
    'M12 4l0 12',
  ],
  pencil: [
    'M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4',
    'M13.5 6.5l4 4',
  ],
  archive: [
    'M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 0 4h-14a2 2 0 0 1 -2 -2',
    'M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-10',
    'M10 12l4 0',
  ],
  more: [
    'M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
  ],
  settings: [
    'M12 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    'M4 6l8 0',
    'M16 6l4 0',
    'M6 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    'M4 12l2 0',
    'M10 12l10 0',
    'M15 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    'M4 18l11 0',
    'M19 18l1 0',
  ],
} as const satisfies Record<string, readonly string[]>;

type IconName = keyof typeof iconPaths;

type AppIconProps = {
  paths: readonly string[];
  /** `fill`: as large as its place (the app frame's icon); else as its text. */
  size: 'text' | 'fill';
};

// An icon in the current text color.
function AppIcon({ paths, size }: AppIconProps) {
  return (
    <svg
      className="time-tracker__icon"
      data-size={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths.map((path) => <path key={path} d={path} />)}
    </svg>
  );
}

const names = Object.keys(iconPaths) as IconName[];

// The icons as content (a button's, the app frame's own).
const appIcons = Object.fromEntries(
  names.map((name) => [name, <AppIcon paths={iconPaths[name]} size={name === 'app' ? 'fill' : 'text'} />]),
) as Record<IconName, ReactElement>;

// The same as CSS images, drawn as masks: the app frame's modules.
const iconImages = Object.fromEntries(
  names.map((name) => [name, icon(iconPaths[name].map((path) => `<path d='${path}'/>`).join(''))]),
) as Record<IconName, string>;
