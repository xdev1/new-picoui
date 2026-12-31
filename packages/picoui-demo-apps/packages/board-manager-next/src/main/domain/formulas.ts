import { collect, count, derived, domainFor, first, min, sum, through, today } from 'domain-spec';

import { agendaItem, agendaSection } from './agenda.js';
import { board } from './board.js';
import { document } from './document.js';
import { meeting } from './meeting.js';
import { membership } from './membership.js';
import { model } from './model.js';
import { organization } from './organization.js';
import { person } from './person.js';

export { computedFields };

const { formulas } = domainFor(model);

const computedFields = [
  formulas(organization, {
    people: count(person, 'organization'),
  }),
  formulas(person, {
    boards: collect(membership, 'person', 'board'),
    roles: collect(membership, 'person', 'role'),
  }),
  formulas(board, {
    chair: first(membership, 'board', 'person', { where: { role: 'chair' } }),
    members: count(membership, 'board'),
    meetings: count(meeting, 'board'),
    nextMeeting: min(meeting, 'board', 'start', { where: { status: 'planned', start: { min: today } } }),
  }),
  formulas(membership, {
    organization: through('person.organization'),
    email: through('person.email'),
  }),
  formulas(meeting, {
    duration: sum(agendaItem, 'meeting', 'duration'),
    end: derived(({ start, duration }) => start.add({ minutes: duration })),
    sections: count(agendaSection, 'meeting'),
    items: count(agendaItem, 'meeting'),
    documents: count(document, 'meeting'),
  }),
  formulas(agendaItem, {
    recorded: derived(({ minutes, decision }) => minutes !== undefined || decision !== undefined),
  }),
];
