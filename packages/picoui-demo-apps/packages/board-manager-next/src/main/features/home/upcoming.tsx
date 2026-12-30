import type { ListCardProps } from 'app-kit';
import { ListCard, useTexts } from 'app-kit';
import type { ReactElement } from 'react';

import { Badge, Column, Columns } from 'picoui/react';

import { meeting } from '../../domain/entities.js';

export { Upcoming };

/** The meetings that come next, and those whose minutes wait for approval. */
function Upcoming(): ReactElement {
  const shown = {
    entity: meeting,
    limit: 6,
    start: ({ start }) => <DateTile date={start.toPlainDate()} />,
    subtitle: ['board', 'start'],
    end: ({ start }) => <DaysUntil date={start.toPlainDate()} />,
  } as const satisfies ListCardProps<typeof meeting>;

  return (
    <Columns>
      <Column spanLarge={6}>
        <ListCard
          {...shown}
          textKey="meetingUpcoming"
          where={{ status: 'planned', start: { min: Temporal.Now.plainDateISO().toPlainDateTime() } }}
          sort="start"
        />
      </Column>
      <Column spanLarge={6}>
        <ListCard {...shown} textKey="meetingToApprove" where={{ minutes: 'draft' }} sort={{ start: 'desc' }} />
      </Column>
    </Columns>
  );
}

type DateProps = { date: Temporal.PlainDate };

function DateTile({ date }: DateProps) {
  const { locale } = useTexts();

  return (
    <div className="board-manager-next__date">
      <span className="board-manager-next__month">{date.toLocaleString(locale, { month: 'short' })}</span>
      <span className="board-manager-next__day">{date.day}</span>
    </div>
  );
}

function DaysUntil({ date }: DateProps) {
  const { locale } = useTexts();
  const { days } = Temporal.Now.plainDateISO().until(date, { largestUnit: 'days' });

  return <Badge>{new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day')}</Badge>;
}
