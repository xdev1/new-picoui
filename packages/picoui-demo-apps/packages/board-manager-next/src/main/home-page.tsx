import { RecordLink, useList, useTexts } from 'app-kit';
import type { ReactElement } from 'react';

import { PageHeader } from 'picoui/react';

import { meeting } from './definition.js';

export { HomePage };

const UPCOMING = {
  where: { status: 'planned' },
  sort: [{ field: 'start', direction: 'asc' }],
  page: { offset: 0, limit: 5 },
} as const;

/** The start page: the next planned meetings. */
function HomePage(): ReactElement {
  const { records } = useList(meeting, UPCOMING);
  const { locale } = useTexts();

  return (
    <section className="board-manager-next__home">
      <PageHeader heading="Board manager" subheading="The next meetings" />
      <ul>
        {records.map((each) => (
          <li key={each.id}>
            <RecordLink to={meeting} id={each.id}>{each.title}</RecordLink>
            {' – '}
            {each.start.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}
          </li>
        ))}
      </ul>
    </section>
  );
}
