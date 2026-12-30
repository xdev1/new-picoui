import { useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { meeting } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { MeetingTable } from './meeting-table.js';

export { MeetingsPage };

/** All meetings. */
function MeetingsPage(): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return <MeetingTable name="meetings" subtitle={t('meetingsSubtitle')} onNew={() => navigateTo(meeting, 'new')} />;
}
