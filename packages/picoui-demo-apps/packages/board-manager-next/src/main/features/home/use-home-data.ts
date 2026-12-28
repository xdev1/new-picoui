import type { RecordOf } from 'app-kit';
import { useData } from 'app-kit/react';

import { board, meeting, membership, organization, person } from '../../domain/entities.js';

export type { HomeData };
export { useHomeData };

/** What the start page shows: counts, the meetings that come next or wait, and records that need a look. */
type HomeData = {
  readonly counts: {
    readonly boards: number;
    readonly planned: number;
    readonly meetings: number;
    readonly people: number;
    readonly organizations: number;
  };
  readonly upcoming: readonly RecordOf<typeof meeting>[];
  readonly toApprove: readonly RecordOf<typeof meeting>[];
  readonly overdue: readonly RecordOf<typeof meeting>[];
  readonly boardsWithoutMeeting: readonly RecordOf<typeof board>[];
  readonly boardsWithoutChair: readonly RecordOf<typeof board>[];
  readonly peopleWithoutOrganization: readonly RecordOf<typeof person>[];
};

/** The start page's data, `undefined` while it loads first. */
function useHomeData(): HomeData | undefined {
  const { data } = useData(
    ['home'],
    async (provider, signal): Promise<HomeData> => {
      const now = Temporal.Now.plainDateTimeISO();
      const none = { offset: 0, limit: 0 };

      const [boards, planned, held, meetings, people, unassigned, organizations] = await Promise.all([
        provider.find(board, { sort: [{ field: 'name', direction: 'asc' }] }, signal),
        provider.find(
          meeting,
          { where: { status: 'planned' }, sort: [{ field: 'start', direction: 'asc' }] },
          signal,
        ),
        provider.find(
          meeting,
          { where: { status: 'held', minutesApproved: false }, sort: [{ field: 'start', direction: 'desc' }] },
          signal,
        ),
        provider.find(meeting, { page: none }, signal),
        provider.find(person, { page: none }, signal),
        provider.find(
          person,
          { where: { organization: { empty: true } }, sort: [{ field: 'name', direction: 'asc' }] },
          signal,
        ),
        provider.find(organization, { page: none }, signal),
      ]);

      const isPast = (each: RecordOf<typeof meeting>) => Temporal.PlainDateTime.compare(each.start, now) < 0;
      const upcoming = planned.records.filter((each) => !isPast(each));
      const withMeeting = new Set(upcoming.map((each) => each.board));

      return {
        counts: {
          boards: boards.total,
          planned: upcoming.length,
          meetings: meetings.total,
          people: people.total,
          organizations: organizations.total,
        },
        upcoming,
        toApprove: held.records,
        overdue: planned.records.filter(isPast),
        boardsWithoutMeeting: boards.records.filter((each) => !withMeeting.has(each.id)),
        boardsWithoutChair: boards.records.filter((each) => each.chair === undefined),
        peopleWithoutOrganization: unassigned.records,
      };
    },
    [board, meeting, membership, organization, person],
  );

  return data;
}
