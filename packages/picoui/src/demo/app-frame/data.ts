import { constant } from '../../main/components/shared/utils.js';
import type { AppFrameCrumb, AppFrameModule } from '../../main/index.js';
import { icons } from '../icons.js';

export { crumbsOf, moduleOf, modules };

// A made-up app's modules.
const modules: readonly AppFrameModule[] = constant([
  { id: 'overview', label: 'Overview', href: '/', icon: icons.home },
  { id: 'boards', label: 'Boards', href: '/boards', icon: icons.folder },
  { id: 'meetings', label: 'Meetings', href: '/meetings', icon: icons.calendar },
  {
    id: 'people',
    label: 'People',
    icon: icons.user,
    children: [
      { id: 'members', label: 'Members', href: '/members' },
      { id: 'guests', label: 'Guests', href: '/guests' },
    ],
  },
]);

// The names of the pages, by the last part of their paths.
const labels: Readonly<Record<string, string>> = constant({
  boards: 'Boards',
  supervisory: 'Supervisory Board',
  meeting: 'Meeting of December 3',
  meetings: 'Meetings',
  members: 'Members',
  guests: 'Guests',
});

// The module of a path: its first part.
function moduleOf(href: string): string {
  return href.split('/')[1] || 'overview';
}

// The way to a path: a crumb per part.
function crumbsOf(href: string): readonly AppFrameCrumb[] {
  const parts = href.split('/').filter((part) => part !== '');

  return parts.map((part, index) => ({
    label: labels[part] ?? part,
    href: `/${parts.slice(0, index + 1).join('/')}`,
  }));
}
