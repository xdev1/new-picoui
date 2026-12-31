import { agendaItem, agendaSection } from '../domain/agenda.js';
import { board } from '../domain/board.js';
import { document } from '../domain/document.js';
import { domain } from '../domain/domain.js';
import { meeting } from '../domain/meeting.js';
import { membership } from '../domain/membership.js';
import { organization } from '../domain/organization.js';
import { person } from '../domain/person.js';
import type { User } from './user.js';
import { allow } from './user.js';

export { access };

const ofOwnBoards = ({ user }: { user: User }) => user.isAdmin || { board: { in: user.boards } };
const ofChairedBoards = ({ user }: { user: User }) => user.isAdmin || { board: { in: user.chairedBoards } };

// The agenda is what the minutes are written in: once they are approved, nobody changes it.
const ofOpenMinutes = { 'meeting.status.minutes': { not: 'approved' } } as const;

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
  // Who may read or change the meeting, may read or change its documents.
  allow(domain, document, { as: 'meeting' }),
  allow(domain, [agendaSection, agendaItem], {
    read: ({ user }) => user.isAdmin || { 'meeting.board': { in: user.boards } },
    write: ({ user }) =>
      user.isAdmin ? ofOpenMinutes : { ...ofOpenMinutes, 'meeting.board': { in: user.chairedBoards } },
  }),
];
