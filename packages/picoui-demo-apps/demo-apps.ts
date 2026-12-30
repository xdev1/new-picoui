import { icon } from './src/main/kit/core/icon.js';

export { demoApps };

// The apps of this package, for picoui's explorer: it looks for a file of this name in every folder beside its own, and
// shows each app as a page. The shape: `DemoApp` of `packages/picoui/src/explorer/demo-apps.ts`.
const demoApps = [
  {
    id: 'board-manager',
    title: 'Board manager',
    description: 'A whole app: boards, meetings, agendas, minutes, members',
    icon: icon(
      `<path d='M3 4h18M4 4v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4M12 16v4M9 20h6M8 12l3-3l2 2l3-3'/>`,
    ),
    load: () => import('./src/main/board-manager/app/board-manager-demo.js').then((module) => module.BoardManagerDemo),
  },
  {
    id: 'file-center',
    title: 'File center',
    description: 'A whole app: storages, folders and files, favorites, a trash',
    icon: icon(
      `<path d='M9 3h3l2 2h5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M17 16v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2'/>`,
    ),
    load: () => import('./src/main/file-center/app/file-center-demo.js').then((module) => module.FileCenterDemo),
  },
  {
    id: 'organizer',
    title: 'Organizer',
    description: 'A whole app: mail, an address book, calendars, tasks',
    icon: icon(
      `<path d='M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M12 12v.01M3 13a20 20 0 0 0 18 0'/>`,
    ),
    load: () => import('./src/main/organizer/app/organizer-demo.js').then((module) => module.OrganizerDemo),
  },
  {
    id: 'time-tracker',
    title: 'Time tracker',
    description: 'A whole app: a timer, a timesheet, reports, projects',
    icon: icon(
      `<path d='M5 13a7 7 0 1 0 14 0a7 7 0 1 0-14 0M14.5 10.5L12 13M17 8l1-1M14 3h-4'/>`,
    ),
    load: () => import('./src/main/time-tracker/app/time-tracker-demo.js').then((module) => module.TimeTrackerDemo),
  },
  {
    id: 'board-manager-next',
    title: 'Board manager (app-kit)',
    description: 'The board manager again, described with domain-spec, on app-kit',
    icon: icon(
      `<path d='M3 4h18M4 4v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4M12 16v4M9 20h6M8 12l3-3l2 2l3-3'/>`,
    ),
    load: () => import('board-manager-next').then((module) => module.BoardManagerNextDemo),
  },
];
