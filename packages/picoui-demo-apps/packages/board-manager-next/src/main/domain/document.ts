import { entity, file, partOf } from 'domain-spec';

import { DocumentId, MeetingId } from './ids.js';

export { document };

const document = entity(DocumentId, {
  fields: {
    meeting: partOf(MeetingId),
    file: file({ required: true }),
  },
});
