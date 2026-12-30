// The business as a whole: what the app and its backend's adapter are built on.

import { defineDomain } from 'domain-spec';

import { agendaItem, agendaSection, board, document, meeting, membership, organization, person } from './entities.js';
import { rules } from './rules.js';

export { domain };

const domain = defineDomain({
  entities: [organization, person, board, membership, meeting, agendaSection, agendaItem, document],
  rules,
});
