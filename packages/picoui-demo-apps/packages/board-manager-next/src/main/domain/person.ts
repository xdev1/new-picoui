import { computed, email, entity, refersTo, text } from 'domain-spec';

import { BoardId, OrganizationId, PersonId } from './ids.js';
import { Role } from './values.js';

export { person };

const person = entity(PersonId, {
  fields: {
    name: text({ required: true }),
    email: email({ required: true }),
    organization: refersTo(OrganizationId, { onDelete: 'clear' }),
    boards: computed(refersTo(BoardId, { multiple: true })),
    roles: computed(Role({ multiple: true })),
  },
});
