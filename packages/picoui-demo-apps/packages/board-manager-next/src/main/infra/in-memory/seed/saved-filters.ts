import type { StoredFilter } from 'app-kit';
import type { AnyEntity, SeedRecords } from 'domain-spec';

import { board, organization } from '../../../domain/entities.js';

export { colleaguesFilters };

/** The colleagues' shared filters by list (made up, to show sharing); their dates are relative to today. */
function colleaguesFilters(seed: readonly SeedRecords[]): Readonly<Record<string, readonly StoredFilter[]>> {
  // A filter on a relation has the records' ids.
  const idsOf = (entity: AnyEntity, ...names: readonly string[]) =>
    seed.flatMap((each) =>
      each.entity === entity
        ? each.records.flatMap((record) => (names.includes(String(record['name'])) ? [record.id ?? ''] : []))
        : []
    );

  return {
    boards: [
      sharedBy('Maria Keller', 'Committees', { name: { text: 'Committee', match: 'contains' } }),
      sharedBy('Jonas Weber', 'Meeting in the next 30 days', { nextMeeting: nextDays(30) }),
    ],
    meetings: [
      sharedBy('Maria Keller', 'Minutes to approve', { status: ['held'], minutes: ['draft'] }),
      sharedBy('Jonas Weber', 'Planned, next 90 days', { status: ['planned'], start: nextDays(90) }),
      sharedBy('Lena Hoffmann', 'Supervisory Board', { board: idsOf(board, 'Supervisory Board') }),
    ],
    members: [
      sharedBy('Lena Hoffmann', 'Audit Committee', { boards: idsOf(board, 'Audit Committee') }),
      sharedBy('Jonas Weber', 'Works Council', { organization: idsOf(organization, 'Works Council') }),
      sharedBy('Lena Hoffmann', 'Investors', {
        organization: idsOf(organization, 'Nordic Capital Partners', 'Gulf Invest', 'Stein Family Office'),
      }),
    ],
    organizations: [
      sharedBy('Maria Keller', 'Stuttgart', { 'address.city': { text: 'Stuttgart', match: 'contains' } }),
    ],
  };
}

// A made-up colleague's shared filter.
function sharedBy(owner: string, name: string, filters: StoredFilter['filters']): StoredFilter {
  return { id: `shared:${owner}:${name}`, name, filters, shared: true, owner };
}

function nextDays(days: number): { from: string; to: string } {
  const today = Temporal.Now.plainDateISO();

  return { from: today.toString(), to: today.add({ days }).toString() };
}
