import type { ListCardProps } from 'app-kit';
import { ListCard, PathLink, useToday } from 'app-kit';
import { today } from 'domain-spec';
import type { ReactElement } from 'react';

import { Badge, Column, Columns } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import { dateTimeText, texts } from '../../shared/texts.js';

export { Upcoming };

const { meeting } = domain.entities;

/** The meetings that come next, and those whose minutes wait for approval. */
function Upcoming(): ReactElement {
  const shown = {
    entity: meeting,
    include: { board: ['name'] },
    limit: 6,
    start: ({ start }) => start && <DateTile date={start.toPlainDate()} />,
    title: ({ id, title }) => <PathLink to={`/meetings/${id}`}>{title}</PathLink>,
    subtitle: ({ related, start }) => `${related.board?.name} · ${start && dateTimeText(start)}`,
    end: ({ start }) => start && <DaysUntil date={start.toPlainDate()} />,
  } as const satisfies Partial<ListCardProps<typeof meeting>>;

  return (
    <Columns>
      <Column spanLarge={6}>
        <ListCard
          {...shown}
          heading={texts.nextMeetings}
          empty={texts.noNextMeetings}
          where={{ status: 'planned', start: { min: today } }}
          sort="start"
        />
      </Column>
      <Column spanLarge={6}>
        <ListCard
          {...shown}
          heading={texts.minutesToApprove}
          empty={texts.noMinutesToApprove}
          where={{ 'status.minutes': 'draft' }}
          sort={[{ by: 'start', direction: 'desc' }]}
        />
      </Column>
    </Columns>
  );
}

type DateProps = { date: Temporal.PlainDate };

function DateTile({ date }: DateProps) {
  return (
    <div className="board-manager-next__date">
      <span className="board-manager-next__month">{date.toLocaleString('en-US', { month: 'short' })}</span>
      <span className="board-manager-next__day">{date.day}</span>
    </div>
  );
}

const relativeDays = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });

function DaysUntil({ date }: DateProps) {
  const { today } = useToday();

  return today && <Badge>{relativeDays.format(today.until(date).days, 'day')}</Badge>;
}
