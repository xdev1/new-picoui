import { belongsTo, computed, email, entity, text } from 'domain-spec';

import { BoardId, OrganizationId, PersonId } from './ids.js';
import { Role } from './values.js';

export { person };

const person = entity(PersonId, {
  fields: {
    name: text({ required: true }),
    email: email({ required: true }),
    organization: belongsTo(OrganizationId, { onDelete: 'clear' }),
    boards: computed(belongsTo(BoardId, { multiple: true })),
    roles: computed(Role({ multiple: true })),
  },
});
