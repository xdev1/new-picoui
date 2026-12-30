import { EntityTable, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { meeting } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { MeetingsPage };

/** All meetings, the latest first. */
function MeetingsPage(): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityTable
      entity={meeting}
      title={t('meetings')}
      subtitle={t('meetingsSubtitle')}
      name="meetings"
      sort={{ start: 'desc' }}
      columns={{
        start: t('start'),
        title: t('title'),
        board: t('board'),
        location: { label: t('location'), hidden: true },
        status: t('status'),
        minutes: t('minutes'),
        items: t('agendaItems'),
        documents: { label: t('documents'), hidden: true },
      }}
      onOpen={({ id }) => navigateTo(meeting, id)}
      onNew={() => navigateTo(meeting, 'new')}
      removable
    />
  );
}
