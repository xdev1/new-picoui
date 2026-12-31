import { useList, useRecord } from 'app-kit';
import type { ReactElement } from 'react';

import { Badge, Heading, Stack } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { BoardId, MeetingId } from '../../domain/ids.js';
import { dateTimeText, minutesTones, texts } from '../../shared/texts.js';
import { AgendaMinutesForm } from '../agenda/agenda-minutes-form.js';

export { MeetingMinutes };

const { agendaItem, agendaSection, meeting, membership } = domain.entities;

/** A held meeting's minutes as one document: every item with its minutes and its decision, below its section. */
function MeetingMinutes({ id }: { id: MeetingId }): ReactElement | null {
  const { record } = useRecord(meeting, id, { board: ['name'] });
  const sections = useList(agendaSection, { where: { meeting: id } });
  const items = useList(agendaItem, { where: { meeting: id } });

  if (record?.status === undefined || sections.isPending || items.isPending) {
    return null;
  }

  const { title, status, start, location, board, related } = record;

  if (status.is !== 'held') {
    return (
      <div className="board-manager-next__document">
        <p className="board-manager-next__muted">
          {status.is === 'cancelled' ? texts.minutesCancelled : texts.minutesPlanned}
        </p>
      </div>
    );
  }

  const facts = [
    related.board?.name,
    start && dateTimeText(start),
    location,
  ];

  // As in the agenda: the items without a section are the last part.
  const parts = [...sections.records, undefined].map((section) => ({
    key: section?.id ?? '',
    title: section?.title ?? texts.otherItems,
    items: items.records.filter((item) => item.section === section?.id),
  }));
  const hasSections = parts.length > 1;

  return (
    <article className="board-manager-next__document">
      <Stack>
        <div>
          <Heading level={3}>{texts.minutesOf(title ?? '')}</Heading>
          <p className="board-manager-next__muted">{facts.filter(Boolean).join(' · ')}</p>
          {board && <BoardMembers board={board} />}
          <Badge tone={minutesTones[status.minutes]}>
            {status.minutes === 'approved' ? texts.approved : texts.minutesDraft}
          </Badge>
        </div>
        {parts.map((part, index) =>
          part.items.length > 0 && (
            <Stack key={part.key}>
              {hasSections && <Heading level={4}>{`${index + 1}. ${part.title}`}</Heading>}
              {part.items.map((item, place) => (
                <AgendaMinutesForm
                  key={item.id}
                  id={item.id}
                  number={hasSections ? `${index + 1}.${place + 1}` : `${place + 1}.`}
                />
              ))}
            </Stack>
          )
        )}
      </Stack>
    </article>
  );
}

function BoardMembers({ board }: { board: BoardId }) {
  const { records } = useList(membership, { where: { board }, include: { person: ['name'] } });
  const names = records.map(({ related }) => related.person?.name).filter(Boolean).join(', ');

  return <p className="board-manager-next__muted">{texts.minutesMembers(names)}</p>;
}
