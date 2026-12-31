import { domainFor, exists } from 'domain-spec';

import { PersonId } from './ids.js';
import { meeting } from './meeting.js';
import { membership } from './membership.js';
import { model } from './model.js';

export { filters };

const { filter } = domainFor(model);

const filters = [
  // The meetings of a person's boards.
  filter(meeting, 'attendee', PersonId, ({ own, given }) => exists(membership, { board: own('board'), person: given })),
];
