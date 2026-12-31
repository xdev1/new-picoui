import { belongsTo, entity, file } from 'domain-spec';

import { DocumentId, MeetingId } from './ids.js';

export { document };

const document = entity(DocumentId, {
  fields: {
    meeting: belongsTo(MeetingId, { required: true, onDelete: 'cascade' }),
    file: file({ required: true }),
  },
});
