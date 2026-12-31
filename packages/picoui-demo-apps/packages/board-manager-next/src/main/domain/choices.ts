import { domainFor, exists, not } from 'domain-spec';

import { agendaItem } from './agenda.js';
import { membership } from './membership.js';
import { model } from './model.js';

export { choices };

const { choicesOf } = domainFor(model);

const choices = [
  // Nobody is on a board twice.
  choicesOf(membership, {
    board: ({ own, from }) => not(exists(membership, { board: own('id'), person: from('person') })),
    person: ({ own, from }) => not(exists(membership, { person: own('id'), board: from('board') })),
  }),
  choicesOf(agendaItem, {
    section: ({ from }) => ({ meeting: from('meeting') }),
    presenter: ({ own, from }) => exists(membership, { person: own('id'), board: from('meeting.board') }),
  }),
];
