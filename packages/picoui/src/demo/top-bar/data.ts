import type { NavTreeFolder, NavTreeGroup, NavTreeItem } from '../../main/index.js';

export { FOLDERS, GROUPS, ICONS, ITEMS, icon };

// A line icon as a CSS image, from the content of its SVG (24 by 24).
const icon = (path: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'>${path}</svg>`,
    )
  }")`;

// Tabler's icons (MIT).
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
  board: icon(`<path d='M4 4h6v8H4zM4 16h6v4H4zM14 12h6v8h-6zM14 4h6v4h-6z'/>`),
  settings: icon(
    `<path d='M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37c1 .608 2.296.07 2.572-1.065'/><path d='M9 12a3 3 0 1 0 6 0a3 3 0 0 0-6 0'/>`,
  ),
  palette: icon(
    `<path d='M12 21a9 9 0 0 1 0-18c4.97 0 9 3.582 9 8c0 1.06-.474 2.078-1.318 2.828S17.693 15 16.5 15H14a2 2 0 0 0-1 3.75A1.3 1.3 0 0 1 12 21'/><path d='M7.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M15.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0'/>`,
  ),
  user: icon(`<path d='M8 7a4 4 0 1 0 8 0a4 4 0 0 0-8 0M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2'/>`),
  logout: icon(
    `<path d='M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2'/><path d='M9 12h12l-3-3m0 6l3-3'/>`,
  ),
  bell: icon(
    `<path d='M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6M9 17v1a3 3 0 0 0 6 0v-1'/>`,
  ),
};

const ITEMS: readonly NavTreeItem[] = [
  { id: 'hr', label: 'Human Resources', href: '#top-hr', icon: ICONS.users },
  {
    id: 'time',
    label: 'Time Tracker',
    href: '#top-time',
    icon: ICONS.clock,
    badge: { text: '3', tone: 'info', label: '3 open requests' },
  },
  { id: 'boards', label: 'Board Manager', href: '#top-boards', icon: ICONS.board },
  {
    id: 'files',
    label: 'File Center',
    href: '#top-files',
    icon: ICONS.folder,
    group: 'Administration',
    description: 'Storages, folders and files',
  },
  {
    id: 'users',
    label: 'Users',
    href: '#top-users',
    icon: ICONS.users,
    group: 'Administration',
    folder: 'Access',
    description: 'Who can sign in',
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '#top-roles',
    icon: ICONS.settings,
    group: 'Administration',
    folder: 'Access',
    description: 'What a role may do, and where it is granted to users and groups',
  },
  { id: 'audit', label: 'Audit log', href: '#top-audit', icon: ICONS.file, group: 'Administration', folder: 'Access' },
  {
    id: 'mail',
    label: 'Mail templates',
    href: '#top-mail',
    icon: ICONS.file,
    group: 'Administration',
    folder: 'Settings',
    description: 'The texts of the system mails',
  },
  { id: 'table', label: 'Data table', href: '#top-table', icon: ICONS.board, group: 'Internals', folder: 'Data' },
  { id: 'upload', label: 'File upload', href: '#top-upload', icon: ICONS.file, group: 'Internals', folder: 'Data' },
  { id: 'dialogs', label: 'Dialogs', href: '#top-dialogs', icon: ICONS.file, group: 'Internals', folder: 'Overlays' },
  { id: 'toasts', label: 'Toasts', href: '#top-toasts', icon: ICONS.bell, group: 'Internals', folder: 'Overlays' },
  { id: 'reports', label: 'Reports', href: '#top-reports', icon: ICONS.file, group: 'Reports' },
  { id: 'exports', label: 'Exports', href: '#top-exports', icon: ICONS.file, group: 'Reports' },
];

const FOLDERS: readonly NavTreeFolder[] = [
  { name: 'Access', group: 'Administration', icon: ICONS.users },
  { name: 'Settings', group: 'Administration', icon: ICONS.settings },
];

const GROUPS: readonly NavTreeGroup[] = [
  // Pinned: in the cockpit's narrow layout, a button of its head line.
  { name: 'Administration', icon: ICONS.settings, pinned: true },
  { name: 'Reports', icon: ICONS.file },
  { name: 'Internals', icon: ICONS.board },
];
