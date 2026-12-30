import type { TabListView } from 'app-kit';

import type { meeting } from '../../domain/entities.js';

export { meetingList };

/** How the meetings show on the pages of a board and of a member. */
const meetingList = {
  columns: ['start', 'title', 'board', 'location', 'status', 'minutes', 'items', 'documents'],
  hidden: ['location', 'documents'],
  sort: { start: 'desc' },
} as const satisfies TabListView<typeof meeting>;
