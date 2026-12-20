import { constant } from '../../main/components/shared/utils.js';
import type { QuickSearchItem } from '../../main/index.js';
import { icons } from '../icons.js';

export { pages };

// A made-up app's pages, for the quick search's page.
const pages: readonly QuickSearchItem[] = constant([
  { id: 'home', label: 'Home', icon: icons.home, description: 'What happens today' },
  { id: 'boards', label: 'Boards', icon: icons.board, description: 'All boards and their members', group: 'Meetings' },
  { id: 'minutes', label: 'Minutes', icon: icons.file, description: 'Of every board meeting', group: 'Meetings' },
  { id: 'users', label: 'Users', icon: icons.users, description: 'Who may sign in', group: 'Administration' },
  { id: 'settings', label: 'Settings', icon: icons.settings, group: 'Administration' },
]);
