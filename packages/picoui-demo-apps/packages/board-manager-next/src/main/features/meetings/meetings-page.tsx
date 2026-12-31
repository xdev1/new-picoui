import { useRouter, useSavedFilters } from 'app-kit';
import type { ReactElement } from 'react';

import { texts } from '../../shared/texts.js';
import { MeetingTable } from './meeting-table.js';

export { MeetingsPage };

/** The meetings of all boards. */
function MeetingsPage(): ReactElement {
  const { navigate } = useRouter();
  const savedFilters = useSavedFilters('board-manager-next:meetings');

  return (
    <MeetingTable
      subtitle={texts.meetingsSubtitle}
      savedFilters={savedFilters}
      onNew={() => navigate('/meetings/new')}
    />
  );
}
