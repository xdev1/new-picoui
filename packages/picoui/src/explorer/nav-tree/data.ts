import { constant } from '../../main/components/shared/utils.js';
import type { NavTreeFolder, NavTreeGroup, NavTreeItem } from '../../main/index.js';
import { icons } from '../icons.js';

export { navFolders, navGroups, navItems };

// A made-up app's navigation, for the pages of the nav tree, the top bar and the cockpit.
const navItems: readonly NavTreeItem[] = constant([
  {
    id: 'home',
    label: 'Home',
    href: '/',
    icon: icons.home,
    description: 'What happens today',
  },
  {
    id: 'time',
    label: 'Time tracking',
    href: '/time',
    icon: icons.clock,
    description: 'Working hours and absences',
    badge: { text: '3', tone: 'info', label: '3 open requests' },
  },
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
    icon: icons.users,
    group: 'People',
    description: 'Everybody who works here',
  },
  {
    id: 'openings',
    label: 'Openings',
    href: '/openings',
    icon: icons.file,
    group: 'People',
    folder: 'Recruiting',
    description: 'The positions to fill',
  },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '/candidates',
    icon: icons.user,
    group: 'People',
    folder: 'Recruiting',
    description: 'Who applied, and for what',
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    icon: icons.folder,
    group: 'Administration',
    description: 'Storages, folders and files',
  },
  {
    id: 'users',
    label: 'Users',
    href: '/users',
    icon: icons.users,
    group: 'Administration',
    folder: 'Access',
    description: 'Who can sign in',
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '/roles',
    icon: icons.settings,
    group: 'Administration',
    folder: 'Access',
    description: 'What a role may do, and who has it',
  },
  {
    id: 'reports',
    label: 'Monthly report',
    href: '/reports',
    icon: icons.file,
    group: 'Reports',
    description: 'The figures of each month',
  },
]);

const navFolders: readonly NavTreeFolder[] = constant([
  { name: 'Recruiting', group: 'People', icon: icons.folder },
  { name: 'Access', group: 'Administration', icon: icons.settings },
]);

const navGroups: readonly NavTreeGroup[] = constant([
  { name: 'People', icon: icons.users },
  { name: 'Administration', icon: icons.settings },
  { name: 'Reports', icon: icons.file },
]);
