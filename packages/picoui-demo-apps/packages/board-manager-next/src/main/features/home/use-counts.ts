import { useData } from 'app-kit';
import type { AnyEntity, WhereOf } from 'domain-spec';

import { board, meeting, organization, person } from '../../domain/entities.js';

export { useCounts };

/** How many records each module has, `undefined` while it loads first. */
function useCounts() {
  const { data } = useData(
    ['counts'],
    async (provider, signal) => {
      const countOf = async <E extends AnyEntity>(entity: E, where?: WhereOf<E>) =>
        (await provider.find(entity, { ...(where && { where }), page: { offset: 0, limit: 0 } }, signal)).total;

      const [boards, planned, meetings, people, organizations] = await Promise.all([
        countOf(board),
        countOf(meeting, { status: 'planned', start: { min: Temporal.Now.plainDateISO().toPlainDateTime() } }),
        countOf(meeting),
        countOf(person),
        countOf(organization),
      ]);

      return { boards, planned, meetings, people, organizations };
    },
    [board, meeting, organization, person],
  );

  return data;
}
