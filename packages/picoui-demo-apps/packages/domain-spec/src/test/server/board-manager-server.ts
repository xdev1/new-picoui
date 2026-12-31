import type { ValueOf } from '../../main/index.js';
import type { Seeds } from '../../main/server/index.js';
import { defineServer, inMemory, seed, serverFor } from '../../main/server/index.js';
import {
  AgendaSectionId,
  agendaItem,
  agendaSection,
  approveMinutes,
  BoardId,
  board,
  cancel,
  document,
  domain,
  ItemDuration,
  MeetingId,
  markHeld,
  meeting,
  membership,
  OrganizationId,
  organization,
  PersonId,
  person,
  recordMinutes,
} from '../board-manager.js';

export type { User };
export { access, admin, anna, backendOf, ben, handlers, LAST_ITEM, rules, seeds, server };

// The server of the board manager of DESIGN.md.

type PersonId = ValueOf<typeof PersonId>;
type BoardId = ValueOf<typeof BoardId>;

type User = { id: PersonId; isAdmin: boolean; boards: readonly BoardId[]; chairedBoards: readonly BoardId[] };

const { allow, handle, onCreate, onSave } = serverFor<User>();

const handlers = [
  handle(
    domain,
    cancel,
    ({ record, params, tx }) => tx.update(meeting, record.id, { status: { is: 'cancelled', ...params } }),
  ),
  handle(
    domain,
    markHeld,
    ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'held', minutes: 'draft' } }),
  ),
  handle(
    domain,
    approveMinutes,
    ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'held', minutes: 'approved' } }),
  ),
  handle(domain, recordMinutes, ({ record, params, tx }) => tx.update(agendaItem, record.id, params)),
];

// The item an agenda ends with: a new one goes before it.
const LAST_ITEM = 'Any other business';

const rules = [
  // Who joins a board does so today.
  onCreate(domain, membership, async ({ record, tx }) => {
    await tx.update(membership, record.id, { since: domain.today() });
  }),

  // A new meeting has the items of every meeting, by the board's chair.
  onCreate(domain, meeting, async ({ record, tx }) => {
    const { chair } = await tx.get(board, record.board);

    const add = (title: string, minutes: number) =>
      tx.create(agendaItem, {
        meeting: record.id,
        title,
        duration: ItemDuration.of(minutes),
        presenter: chair,
      });

    await add('Opening and adoption of the agenda', 5);
    await add('Approval of the minutes of the last meeting', 5);
    await add(LAST_ITEM, 10);
  }),

  // An item that is new or got another section goes to the section's end; without a section, before the last item.
  onSave(domain, agendaItem, async ({ record, before, tx }) => {
    if (before !== undefined && before.section === record.section) {
      return;
    }

    const { records } = await tx.find(agendaItem, {
      where: { meeting: record.meeting, section: record.section ?? { empty: true } },
    });

    const last = records.findLast((each) => each.id !== record.id);

    if (last !== undefined) {
      const isLast = record.section === undefined && last.title === LAST_ITEM;

      await tx.move(agendaItem, record.id, isLast ? { before: last.id } : { after: last.id });
    }
  }),
];

const ofOwnBoards = ({ user }: { user: User }) => user.isAdmin || { board: { in: user.boards } };
const ofChairedBoards = ({ user }: { user: User }) => user.isAdmin || { board: { in: user.chairedBoards } };

const access = [
  allow(domain, [organization, person, board], {
    read: () => true,
    write: ({ user }) => user.isAdmin,
  }),
  allow(domain, membership, { read: () => true, write: ofChairedBoards }),
  allow(domain, meeting, {
    read: ofOwnBoards,
    write: ofChairedBoards,
    actions: { cancel: ofChairedBoards, markHeld: ofChairedBoards, approveMinutes: ofChairedBoards },
  }),
  // An agenda belongs to its meeting: who may read or change that one, may read or change these.
  allow(domain, [agendaSection, agendaItem, document], { as: 'meeting' }),
];

const server = defineServer({ domain, handlers, rules, access, userId: (user: User) => user.id });

const at = (text: string) => Temporal.PlainDateTime.from(text);
const [b1, b2, b3] = ['b1', 'b2', 'b3'].map((each) => BoardId.of(each)) as [BoardId, BoardId, BoardId];
const [annaId, benId, carlaId] = ['anna', 'ben', 'carla'].map((each) => PersonId.of(each)) as [
  PersonId,
  PersonId,
  PersonId,
];
const o1 = OrganizationId.of('o1');
const m1 = MeetingId.of('m1');

const seeds: readonly Seeds[] = [
  seed(organization, [{ id: 'o1', name: 'Acme', address: { city: 'Berlin' } }, {
    id: 'o2',
    name: 'Zeta',
    address: {},
  }]),
  seed(person, [
    { id: 'anna', name: 'Anna', email: 'anna@example.org', organization: o1 },
    { id: 'ben', name: 'Ben', email: 'ben@example.org', organization: o1 },
    { id: 'carla', name: 'Carla', email: 'carla@example.org' },
  ]),
  seed(board, [{ id: 'b1', name: 'Supervisory board' }, { id: 'b2', name: 'Audit committee' }, {
    id: 'b3',
    name: 'Works council',
  }]),
  seed(membership, [
    { id: 'ms1', board: b1, person: annaId, role: 'chair' },
    { id: 'ms2', board: b1, person: benId },
    { id: 'ms3', board: b2, person: benId, role: 'chair' },
    { id: 'ms4', board: b2, person: annaId, role: 'secretary' },
    { id: 'ms5', board: b3, person: carlaId, role: 'chair' },
  ]),
  seed(meeting, [
    { id: 'm1', board: b1, title: 'Budget', start: at('2027-02-01T10:00') },
    { id: 'm2', board: b1, title: 'Strategy', start: at('2027-01-20T09:00') },
    { id: 'm3', board: b1, title: 'Review', start: at('2026-11-02T09:00'), status: { is: 'held', minutes: 'draft' } },
    { id: 'm4', board: b2, title: 'Audit', start: at('2027-03-01T09:00'), location: 'Room 2' },
    { id: 'm5', board: b3, title: 'Staff', start: at('2027-01-05T09:00'), status: { is: 'cancelled', reason: 'ill' } },
  ]),
  seed(agendaSection, [{ id: 's1', meeting: m1, title: 'Finance' }, { id: 's2', meeting: m1, title: 'People' }]),
  seed(agendaItem, [
    { id: 'i1', meeting: m1, title: 'Opening', duration: ItemDuration.of(5), presenter: annaId },
    { id: 'i2', meeting: m1, title: 'Numbers', section: AgendaSectionId.of('s1'), duration: ItemDuration.of(30) },
    { id: 'i3', meeting: m1, title: LAST_ITEM, duration: ItemDuration.of(10), decision: 'None' },
  ]),
];

const backendOf = () => inMemory(server, { seed: seeds });

const admin: User = { id: carlaId, isAdmin: true, boards: [], chairedBoards: [] };
const anna: User = { id: annaId, isAdmin: false, boards: [b1, b2], chairedBoards: [b1] };
const ben: User = { id: benId, isAdmin: false, boards: [b1, b2], chairedBoards: [b2] };
