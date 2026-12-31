import { choicesOf, exists, not } from 'domain-spec';

import { agendaItem } from './agenda.js';
import { membership } from './membership.js';
import { model } from './model.js';

export { choices };

const choices = [
  // Nobody is on a board twice.
  choicesOf(model, membership, {
    board: ({ own, from }) => not(exists(membership, { board: own('id'), person: from('person') })),
    person: ({ own, from }) => not(exists(membership, { person: own('id'), board: from('board') })),
  }),
  choicesOf(model, agendaItem, {
    section: ({ from }) => ({ meeting: from('meeting') }),
    presenter: ({ own, from }) => exists(membership, { person: own('id'), board: from('meeting.board') }),
  }),
];
