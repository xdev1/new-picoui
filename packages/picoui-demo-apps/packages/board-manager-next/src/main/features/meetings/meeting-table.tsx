import type { EntityTableProps } from 'app-kit';
import { EntityTable, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { meeting } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { MeetingTable };

type MeetingTableProps = Pick<EntityTableProps<typeof meeting>, 'subtitle' | 'name' | 'where' | 'onNew'>;

/** The meetings, the latest first: all of them, or those of a board or a member. */
function MeetingTable({ where, ...props }: MeetingTableProps): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityTable
      entity={meeting}
      title={t('meetings')}
      {...(where && { where })}
      sort={{ start: 'desc' }}
      columns={{
        start: t('start'),
        title: t('title'),
        // On a board's page all are the board's.
        ...(where?.board === undefined && { board: t('board') }),
        location: { label: t('location'), hidden: true },
        status: t('status'),
        minutes: t('minutes'),
        items: t('agendaItems'),
        documents: { label: t('documents'), hidden: true },
      }}
      onOpen={({ id }) => navigateTo(meeting, id)}
      removable
      {...props}
    />
  );
}
