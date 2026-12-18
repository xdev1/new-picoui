import type { DataProvider } from 'app-kit';
import { computedValues, entityFilters, handle, inMemoryProvider, seed } from 'app-kit';

import {
  agendaItem,
  agendaSection,
  app,
  approveMinutes,
  board,
  cancel,
  document,
  markHeld,
  meeting,
  membership,
  organization,
  person,
  ROLES,
  recordMinutes,
} from './definition.js';

export { createData };

const at = (text: string) => Temporal.PlainDateTime.from(text);
const day = (text: string) => Temporal.PlainDate.from(text);

/**
 * The board manager's backend in memory: its first records, what it computes (a person's boards and roles, a board's
 * chair and next meeting, a meeting's minutes), the meetings' filter by attendee, and the actions.
 */
function createData(): DataProvider {
  return inMemoryProvider(app, {
    delay: 150,
    seed: [
      seed(organization, [
        {
          id: 'o1',
          name: 'Acme Holding',
          description: 'The group\'s holding company.',
          address: { street: 'Hauptstraße 1', zipCode: '10115', city: 'Berlin', country: 'de' },
          website: 'https://acme.example.com',
        },
        { id: 'o2', name: 'Globex', address: { city: 'Zurich', country: 'ch' }, website: 'https://globex.example.com' },
        { id: 'o3', name: 'Initech', address: { city: 'Austin', country: 'us' } },
      ]),
      seed(person, [
        { id: 'p1', name: 'Ada Lovelace', email: 'ada@acme.example.com', organization: 'o1' },
        { id: 'p2', name: 'Alan Turing', email: 'alan@acme.example.com', organization: 'o1' },
        { id: 'p3', name: 'Grace Hopper', email: 'grace@globex.example.com', organization: 'o2' },
        { id: 'p4', name: 'Edsger Dijkstra', email: 'edsger@globex.example.com', organization: 'o2' },
        { id: 'p5', name: 'Barbara Liskov', email: 'barbara@initech.example.com', organization: 'o3' },
        { id: 'p6', name: 'Donald Knuth', email: 'don@example.com' },
      ]),
      seed(board, [
        { id: 'b1', name: 'Supervisory board', description: 'Oversees the management.' },
        { id: 'b2', name: 'Audit committee', description: 'Reviews the accounts.' },
        { id: 'b3', name: 'Works council' },
      ]),
      seed(membership, [
        { board: 'b1', person: 'p1', role: 'chair', since: day('2023-01-01') },
        { board: 'b1', person: 'p2', role: 'viceChair', since: day('2023-01-01') },
        { board: 'b1', person: 'p3', role: 'member', since: day('2024-06-01') },
        { board: 'b2', person: 'p3', role: 'chair', since: day('2024-01-01') },
        { board: 'b2', person: 'p4', role: 'secretary' },
        { board: 'b3', person: 'p5', role: 'member' },
        { board: 'b3', person: 'p6', role: 'member' },
      ]),
      seed(meeting, [
        {
          id: 'm1',
          board: 'b1',
          title: 'Annual review',
          start: at('2026-03-12T10:00'),
          location: 'Berlin',
          status: 'held',
        },
        { id: 'm2', board: 'b1', title: 'Budget 2027', start: at('2027-01-20T09:30'), location: 'Berlin' },
        { id: 'm3', board: 'b2', title: 'Audit kickoff', start: at('2027-02-03T14:00'), location: 'Zurich' },
        {
          id: 'm4',
          board: 'b2',
          title: 'Year-end closing',
          start: at('2026-11-28T14:00'),
          status: 'held',
          minutesApproved: true,
        },
        { id: 'm5', board: 'b3', title: 'Spring assembly', start: at('2027-04-02T16:00') },
      ]),
      seed(agendaSection, [
        { id: 's1', meeting: 'm2', title: 'Opening' },
        { id: 's2', meeting: 'm2', title: 'Budget' },
      ]),
      seed(agendaItem, [
        { meeting: 'm1', title: 'Report of the chair', presenter: 'p1', duration: 20, minutes: 'Presented and noted.' },
        { meeting: 'm1', title: 'Outlook', presenter: 'p2', duration: 30 },
        { meeting: 'm2', section: 's1', title: 'Welcome', presenter: 'p1', duration: 5 },
        { meeting: 'm2', section: 's2', title: 'Draft budget', presenter: 'p2', duration: 45 },
        { meeting: 'm2', title: 'Any other business', duration: 10 },
        { meeting: 'm4', title: 'Closing accounts', presenter: 'p3', duration: 60, decision: 'Approved.' },
      ]),
      seed(document, [
        { meeting: 'm1', name: 'Annual report 2025.pdf' },
        { meeting: 'm2', name: 'Budget draft.xlsx' },
      ]),
    ],
    computed: [
      computedValues(person, {
        boards: (record, db) => db.all(membership).flatMap((each) => (each.person === record.id ? [each.board] : [])),
        roles: (record, db) =>
          ROLES.filter((role) => db.all(membership).some((each) => each.person === record.id && each.role === role)),
      }),
      computedValues(board, {
        chair: (record, db) =>
          db.all(membership).find((each) => each.board === record.id && each.role === 'chair')?.person,
        nextMeeting: (record, db) =>
          db
            .all(meeting)
            .filter((each) => each.board === record.id && each.status === 'planned')
            .map((each) => each.start)
            .sort(Temporal.PlainDateTime.compare)[0],
      }),
      computedValues(meeting, {
        minutes: (record, db) => {
          if (record.minutesApproved) {
            return 'approved';
          }

          const items = db.all(agendaItem).filter((each) => each.meeting === record.id);

          return items.some((each) => (each.minutes ?? '') !== '' || (each.decision ?? '') !== '') ? 'draft' : 'none';
        },
      }),
    ],
    filters: [
      entityFilters(meeting, {
        attendee: (record, value, db) =>
          db.all(membership).some((each) => each.person === value && each.board === record.board),
      }),
    ],
    actions: [
      handle(cancel, () => ({ status: 'cancelled' })),
      handle(markHeld, () => ({ status: 'held' })),
      handle(approveMinutes, () => ({ minutesApproved: true })),
      handle(recordMinutes, (_record, params) => params),
    ],
  });
}
