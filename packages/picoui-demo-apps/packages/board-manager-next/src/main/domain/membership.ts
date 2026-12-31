import { belongsTo, computed, date, email, link, today } from 'domain-spec';

import { BoardId, MembershipId, OrganizationId, PersonId } from './ids.js';
import { Role } from './values.js';

export { membership };

const membership = link(MembershipId, {
  between: { board: BoardId, person: PersonId },
  fields: {
    role: Role({ required: true, default: 'member' }),
    since: date({ readOnly: true, default: today }),
    organization: computed(belongsTo(OrganizationId)),
    email: computed(email()),
  },
  sort: 'role',
});
