import { exists, filter } from 'domain-spec';

import { PersonId } from './ids.js';
import { meeting } from './meeting.js';
import { membership } from './membership.js';
import { model } from './model.js';

export { filters };

const filters = [
  // The meetings of a person's boards.
  filter(
    model,
    meeting,
    'attendee',
    PersonId,
    ({ own, given }) => exists(membership, { board: own('board'), person: given }),
  ),
];
