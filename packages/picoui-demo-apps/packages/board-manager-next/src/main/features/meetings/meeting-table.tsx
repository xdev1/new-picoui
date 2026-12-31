import type { EntityTableProps } from 'app-kit';
import { EntityTable, useRouter } from 'app-kit';
import type { ReactElement } from 'react';

import { domain } from '../../domain/domain.js';
import { minutesNames, minutesTones, statusNames, statusTones, texts } from '../../shared/texts.js';

export { MeetingTable };

type MeetingTableProps = Pick<
  EntityTableProps<typeof domain.entities.meeting>,
  'subtitle' | 'where' | 'savedFilters' | 'onNew'
>;

/** The meetings, the latest first: all of them, or those of a board or a member. */
function MeetingTable({ where = {}, ...props }: MeetingTableProps): ReactElement {
  const { navigate } = useRouter();

  return (
    <EntityTable
      entity={domain.entities.meeting}
      title={texts.meetings}
      where={where}
      sort={[{ by: 'start', direction: 'desc' }]}
      columns={{
        start: texts.start,
        title: texts.title,
        // On a board's page all are the board's.
        ...(!('board' in where) && { 'board.name': texts.board }),
        location: { label: texts.location, hidden: true },
        status: {
          label: texts.status,
          labels: statusNames,
          tones: statusTones,
        },
        'status.minutes': {
          label: texts.minutes,
          labels: minutesNames,
          tones: minutesTones,
        },
        items: texts.agendaItems,
        documents: { label: texts.documents, hidden: true },
      }}
      onOpen={({ id }) => navigate(`/meetings/${id}`)}
      removable={{ question: texts.deleteMeetings }}
      {...props}
    />
  );
}
