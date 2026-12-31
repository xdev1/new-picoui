import { belongsTo, choice, computed, dateTime, entity, longText, number, oneOf, text } from 'domain-spec';

import { BoardId, MeetingId } from './ids.js';

export { meeting };

const meeting = entity(MeetingId, {
  fields: {
    board: belongsTo(BoardId, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    start: dateTime({ required: true }),
    location: text({ default: 'Board room, headquarters' }),
    status: oneOf({
      planned: {},
      held: { minutes: choice(['draft', 'approved'], { required: true }) },
      cancelled: { reason: longText({ required: true }) },
    }, { readOnly: true, default: 'planned' }),
    duration: computed(number({ required: true, format: 'minutes' })),
    end: computed(dateTime()),
    sections: computed(number({ required: true })),
    items: computed(number({ required: true })),
    documents: computed(number({ required: true })),
  },
});
