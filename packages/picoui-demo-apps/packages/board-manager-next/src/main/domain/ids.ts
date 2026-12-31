import type { ValueOf } from 'domain-spec';
import { id } from 'domain-spec';

export { AgendaItemId, AgendaSectionId, BoardId, DocumentId, MeetingId, MembershipId, OrganizationId, PersonId };

const OrganizationId = id('organization');
const PersonId = id('person');
const BoardId = id('board');
const MembershipId = id('membership');
const MeetingId = id('meeting');
const AgendaSectionId = id('agendaSection');
const AgendaItemId = id('agendaItem');
const DocumentId = id('document');

// Of the ids, the types an app names itself.
type PersonId = ValueOf<typeof PersonId>;
type BoardId = ValueOf<typeof BoardId>;
type OrganizationId = ValueOf<typeof OrganizationId>;
type MembershipId = ValueOf<typeof MembershipId>;
type MeetingId = ValueOf<typeof MeetingId>;
type AgendaSectionId = ValueOf<typeof AgendaSectionId>;
type AgendaItemId = ValueOf<typeof AgendaItemId>;
type DocumentId = ValueOf<typeof DocumentId>;
