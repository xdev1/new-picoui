import type { NavTreeItem } from '../../main/index.js';

export { HEADLINE_ICON, ICONS, ITEMS };

// The data of the nav tree's demo, shared by its two sides.

// Tabler's icons (MIT), as CSS images.
const icon = (path: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'>${path}</svg>`,
    )
  }")`;

const ICONS = {
  home: icon(
    `<path d='M5 12H3l9-9l9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7'/><path d='M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6'/>`,
  ),
  users: icon(
    `<path d='M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85'/>`,
  ),
  clock: icon(`<path d='M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 3'/>`),
  folder: icon(`<path d='M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2'/>`),
  file: icon(
    `<path d='M14 3v4a1 1 0 0 0 1 1h4'/><path d='M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2'/>`,
  ),
  settings: icon(`<path d='M4 6h16M4 12h16M4 18h16'/>`),
};

const ITEMS: readonly NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '#nav-home', icon: ICONS.home, description: 'The start page' },
  { id: 'employees', label: 'Employees', href: '#nav-employees', icon: ICONS.users, group: 'People' },
  {
    id: 'time',
    label: 'Time tracking',
    href: '#nav-time',
    icon: ICONS.clock,
    group: 'People',
    badge: { text: '3', tone: 'info', label: '3 open requests' },
  },
  { id: 'openings', label: 'Openings', href: '#nav-openings', icon: ICONS.file, group: 'People', folder: 'Recruiting' },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '#nav-candidates',
    icon: ICONS.users,
    group: 'People',
    folder: 'Recruiting',
    badge: { text: 'New', tone: 'success' },
  },
  { id: 'files', label: 'Files', href: '#nav-files', icon: ICONS.folder, group: 'Administration' },
  { id: 'users', label: 'Users', href: '#nav-users', icon: ICONS.users, group: 'Administration', folder: 'Access' },
  {
    id: 'roles',
    label: 'Roles',
    href: '#nav-roles',
    icon: ICONS.settings,
    group: 'Administration',
    folder: 'Access',
    badge: { tone: 'danger', label: 'Needs attention' },
  },
  {
    id: 'audit',
    label: 'Audit log with a rather long name',
    href: '#nav-audit',
    icon: ICONS.file,
    group: 'Administration',
    folder: 'Access',
  },
];

// The headline's icon: Tabler's `building` (MIT).
const HEADLINE_ICON = icon(
  `<path d='M3 21h18M9 8h1M9 12h1M9 16h1M14 8h1M14 12h1M14 16h1M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16'/>`,
);
