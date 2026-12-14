import { constant } from '../../main/components/shared/utils.js';
import type { AppFrameCrumb, AppFrameLink, AppFrameModule, AppFrameStep } from '../../main/index.js';
import { ICONS, icon } from '../top-bar/data.js';

export type { DemoHistory, DemoPage };
export { APP_ICON, createDemoHistory, MODULES, pageOf, SWITCHER, WIDTHS };

// The app's icon (Tabler's `layout-board`, MIT), for the slot `icon`.
const APP_ICON = /* html */ `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"/><path d="M4 9h8"/><path d="M12 15h8"/><path d="M12 4v16"/>
  </svg>
`;

// The widths of the demo's frame: wide, narrow (the tabs as a menu), a phone.
const WIDTHS = constant(['100%', '50rem', '36rem', '24rem']);

const MODULES: readonly AppFrameModule[] = constant([
  {
    id: 'overview',
    label: 'Overview',
    href: '/',
    icon: icon(`<path d='M5 12l-2 0l9-9l9 9l-2 0M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7'/>`),
  },
  { id: 'boards', label: 'Boards', href: '/boards', icon: ICONS.folder },
  {
    id: 'meetings',
    label: 'Meetings',
    href: '/meetings',
    icon: icon(`<rect x='4' y='5' width='16' height='16' rx='2'/><path d='M16 3v4M8 3v4M4 11h16'/>`),
  },
  {
    id: 'people',
    label: 'People',
    icon: ICONS.user,
    children: [
      { id: 'members', label: 'Members', href: '/members' },
      { id: 'guests', label: 'Guests', href: '/guests' },
    ],
  },
]);

const SWITCHER: readonly AppFrameLink[] = constant([
  { id: 'board-manager', label: 'Board Manager', href: '/' },
  { id: 'human-resources', label: 'Human Resources', href: '/human-resources' },
  { id: 'time-tracker', label: 'Time Tracker', href: '/time-tracker' },
]);

// A page of the made-up app: its module, its crumbs after "Home", and where its content leads.
type DemoPage = {
  title: string;
  module: string;
  crumbs: readonly AppFrameCrumb[];
  links: readonly AppFrameLink[];
};

const PAGES: Readonly<Record<string, DemoPage>> = constant({
  '/': { title: 'Overview', module: 'overview', crumbs: [], links: [] },
  '/boards': {
    title: 'Boards',
    module: 'boards',
    crumbs: [{ label: 'Boards', href: '/boards' }],
    links: [
      { id: 'supervisory', label: 'Supervisory Board', href: '/boards/supervisory' },
      { id: 'advisory', label: 'Advisory Board', href: '/boards/advisory' },
    ],
  },
  '/boards/supervisory': {
    title: 'Supervisory Board',
    module: 'boards',
    crumbs: [{ label: 'Boards', href: '/boards' }, { label: 'Supervisory Board', href: '/boards/supervisory' }],
    links: [{ id: 'meeting', label: 'Meeting of December 3', href: '/boards/supervisory/meeting' }],
  },
  '/boards/supervisory/meeting': {
    title: 'Meeting of December 3',
    module: 'boards',
    crumbs: [
      { label: 'Boards', href: '/boards' },
      { label: 'Supervisory Board', href: '/boards/supervisory' },
      { label: 'Meeting of December 3', href: '/boards/supervisory/meeting' },
    ],
    links: [],
  },
  '/boards/advisory': {
    title: 'Advisory Board',
    module: 'boards',
    crumbs: [{ label: 'Boards', href: '/boards' }, { label: 'Advisory Board', href: '/boards/advisory' }],
    links: [],
  },
  '/meetings': { title: 'Meetings', module: 'meetings', crumbs: [{ label: 'Meetings', href: '/meetings' }], links: [] },
  '/members': { title: 'Members', module: 'members', crumbs: [{ label: 'Members', href: '/members' }], links: [] },
  '/guests': { title: 'Guests', module: 'guests', crumbs: [{ label: 'Guests', href: '/guests' }], links: [] },
});

// The page of a path; a path of another app (the switcher's) has none.
function pageOf(href: string): DemoPage | undefined {
  return PAGES[href];
}

// A made-up router's history: the pages visited, and where Back and Forward lead.
type DemoHistory = {
  readonly href: string;
  readonly back: AppFrameStep | null;
  readonly forward: AppFrameStep | null;
  go(href: string): void;
  stepBack(): void;
  stepForward(): void;
};

function createDemoHistory(): DemoHistory {
  let entries = ['/'];
  let index = 0;

  const stepOf = (href: string | undefined): AppFrameStep | null =>
    href === undefined ? null : { page: pageOf(href)?.title ?? href };

  return {
    get href() {
      return entries[index]!;
    },
    get back() {
      return stepOf(entries[index - 1]);
    },
    get forward() {
      return stepOf(entries[index + 1]);
    },
    go(href) {
      if (href !== entries[index]) {
        entries = [...entries.slice(0, index + 1), href];
        index += 1;
      }
    },
    stepBack() {
      index = Math.max(0, index - 1);
    },
    stepForward() {
      index = Math.min(entries.length - 1, index + 1);
    },
  };
}
