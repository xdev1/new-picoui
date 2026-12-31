import { belongsTo, computed, dateTime, entity, longText, number, text } from 'domain-spec';

import { BoardId, PersonId } from './ids.js';

export { board };

const board = entity(BoardId, {
  fields: {
    name: text({ required: true }),
    description: longText(),
    chair: computed(belongsTo(PersonId)),
    members: computed(number({ required: true })),
    meetings: computed(number({ required: true })),
    nextMeeting: computed(dateTime()),
  },
});
