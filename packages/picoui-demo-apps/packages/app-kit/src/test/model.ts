import {
  action,
  belongsTo,
  boolean,
  choice,
  computed,
  computedValues,
  count,
  dateTime,
  defineDomain,
  email,
  entity,
  entityFilters,
  fields,
  group,
  link,
  longText,
  number,
  text,
  url,
} from '../main/index.js';

export { agendaItem, approve, board, cancel, domain, meeting, membership, organization, person };

// A small model of the board manager, for the tests: every kind of relation, a group, a link, actions.

const address = fields({ street: text(), city: text(), country: choice(['de', 'fr', 'us']) });

const organization = entity('organization', {
  fields: {
    name: text({ required: true, unique: true }),
    address: group(address),
    website: url(),
    people: count(() => person, 'organization'),
  },
  title: 'name',
});

const person = entity('person', {
  fields: {
    name: text({ required: true }),
    email: email({ required: true }),
    organization: belongsTo(() => organization, { onDelete: 'clear' }),
    boards: computed(belongsTo(() => board, { multiple: true })),
  },
  title: 'name',
});

const board = entity('board', {
  fields: {
    name: text({ required: true }),
    description: longText(),
    members: count(() => membership, 'board'),
  },
  title: 'name',
});

const membership = link('membership', {
  between: { board: () => board, person: () => person },
  fields: { role: choice(['chair', 'member'], { required: true }) },
  sort: 'role',
});

const meeting = entity('meeting', {
  fields: {
    board: belongsTo(() => board, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    start: dateTime({ required: true }),
    status: choice(['planned', 'held', 'cancelled'], { readOnly: true, default: 'planned' }),
    approved: boolean({ readOnly: true }),
    items: count(() => agendaItem, 'meeting'),
  },
  filters: { attendee: belongsTo(() => person) },
  title: 'title',
});

const agendaItem = entity('agendaItem', {
  fields: {
    meeting: belongsTo(() => meeting, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    duration: number({ required: true, min: 5, max: 240, default: 15 }),
    presenter: belongsTo(() => person),
  },
  title: 'title',
  order: 'meeting',
  among: { presenter: (values) => ({ organization: values.title === undefined ? undefined : 'o1' }) },
});

const cancel = action(meeting, 'cancel', {
  params: fields({ reason: longText({ required: true }) }),
  confirm: 'critical',
  when: (record) => record.status === 'planned',
  run: () => ({ status: 'cancelled' }),
});

const approve = action(meeting, 'approve', {
  confirm: true,
  when: (record) => record.status === 'held',
  run: () => ({ approved: true }),
});

const domain = defineDomain({
  entities: [organization, person, board, membership, meeting, agendaItem],
  rules: [
    computedValues(person, {
      boards: (record, records) =>
        records.all(membership).flatMap((each) => (each.person === record.id ? [each.board] : [])),
    }),
    entityFilters(meeting, {
      attendee: (record, value, records) =>
        records.all(membership).some((each) => each.person === value && each.board === record.board),
    }),
  ],
});
