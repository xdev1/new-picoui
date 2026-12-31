import { belongsTo, boolean, computed, entity, longText, text } from 'domain-spec';

import { AgendaItemId, AgendaSectionId, MeetingId, PersonId } from './ids.js';
import { ItemDuration } from './values.js';

export { agendaItem, agendaSection };

const agendaSection = entity(AgendaSectionId, {
  fields: {
    meeting: belongsTo(MeetingId, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
  },
  order: 'meeting',
});

const agendaItem = entity(AgendaItemId, {
  fields: {
    meeting: belongsTo(MeetingId, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    section: belongsTo(AgendaSectionId, { onDelete: 'clear' }),
    presenter: belongsTo(PersonId, { onDelete: 'clear' }),
    duration: ItemDuration({ required: true, default: 15 }),
    description: longText(),
    minutes: longText(),
    decision: longText(),
    recorded: computed(boolean()),
  },
  order: 'meeting',
});
