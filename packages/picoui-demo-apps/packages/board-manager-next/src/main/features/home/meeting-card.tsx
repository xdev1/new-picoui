import type { RecordOf } from 'app-kit';
import { RecordLink, useTexts } from 'app-kit/react';
import type { ReactElement } from 'react';

import { Badge, Card, Column, Stack } from 'picoui/react';

import { meeting } from '../../domain/entities.js';

export { MeetingCard };

type MeetingCardProps = {
  heading: string;
  meetings: readonly RecordOf<typeof meeting>[];
  /** What it says without any. */
  empty: string;
};

/** Meetings in a card, a column of the page, each with its day, its board, and how far away it is. */
function MeetingCard({ heading, meetings, empty }: MeetingCardProps): ReactElement {
  return (
    <Column spanLarge={6}>
      <Card heading={heading} actions={meetings.length > 0 && <Badge>{meetings.length}</Badge>}>
        {meetings.length === 0
          ? <p className="board-manager-next__muted">{empty}</p>
          : <Stack gap="small">{meetings.map((each) => <MeetingRow key={each.id} record={each} />)}</Stack>}
      </Card>
    </Column>
  );
}

function MeetingRow({ record }: { record: RecordOf<typeof meeting> }) {
  const { locale } = useTexts();
  const { start } = record;
  const day = start.toPlainDate();
  const { days } = Temporal.Now.plainDateISO().until(day, { largestUnit: 'days' });
  const date = start.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="board-manager-next__meeting">
      <div className="board-manager-next__date">
        <span className="board-manager-next__month">{day.toLocaleString(locale, { month: 'short' })}</span>
        <span className="board-manager-next__day">{day.day}</span>
      </div>
      <div className="board-manager-next__meeting-text">
        <div className="board-manager-next__line">
          <RecordLink to={meeting} id={record.id}>{record.title}</RecordLink>
        </div>
        <div className="board-manager-next__line board-manager-next__muted">
          {record.refs['board']?.[0]?.title} · {date}
        </div>
      </div>
      <Badge>{new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day')}</Badge>
    </div>
  );
}
