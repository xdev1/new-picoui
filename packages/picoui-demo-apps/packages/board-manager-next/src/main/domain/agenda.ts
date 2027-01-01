import { boolean, computed, entity, longText, partOf, refersTo, text } from 'domain-spec';

import { AgendaItemId, AgendaSectionId, MeetingId, PersonId } from './ids.js';
import { ItemDuration } from './values.js';

export { agendaItem, agendaSection };

const agendaSection = entity(AgendaSectionId, {
  fields: {
    meeting: partOf(MeetingId),
    title: text({ required: true }),
  },
  order: 'meeting',
});

const agendaItem = entity(AgendaItemId, {
  fields: {
    meeting: partOf(MeetingId),
    title: text({ required: true }),
    section: refersTo(AgendaSectionId, { onDelete: 'clear' }),
    presenter: refersTo(PersonId, { onDelete: 'clear' }),
    duration: ItemDuration({ required: true, default: 15 }),
    description: longText(),
    minutes: longText(),
    decision: longText(),
    recorded: computed(boolean()),
  },
  order: 'meeting',
});
