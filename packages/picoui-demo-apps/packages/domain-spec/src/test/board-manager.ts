import {
  action,
  belongsTo,
  boolean,
  check,
  choice,
  choicesOf,
  collect,
  computed,
  count,
  date,
  dateTime,
  defineDomain,
  defineModel,
  derived,
  email,
  entity,
  exists,
  file,
  filter,
  first,
  formulas,
  fromToday,
  group,
  id,
  link,
  longText,
  min,
  not,
  number,
  oneOf,
  search,
  sum,
  text,
  through,
  url,
  valueType,
} from '../main/index.js';

export {
  AgendaItemId,
  AgendaSectionId,
  agendaItem,
  agendaSection,
  approveMinutes,
  BoardId,
  board,
  cancel,
  computedFields,
  document,
  domain,
  ItemDuration,
  MeetingId,
  MembershipId,
  markHeld,
  meeting,
  membership,
  model,
  OrganizationId,
  organization,
  PersonId,
  person,
  Role,
  recordMinutes,
};

// The board manager of DESIGN.md.

const countries = ['DE', 'FR'] as const;

const OrganizationId = id('organization');
const PersonId = id('person');
const BoardId = id('board');
const MembershipId = id('membership');
const MeetingId = id('meeting');
const AgendaSectionId = id('agendaSection');
const AgendaItemId = id('agendaItem');
const DocumentId = id('document');

const Role = valueType('role', choice(['chair', 'viceChair', 'secretary', 'member']));
const Country = valueType('country', choice(countries));
const ItemDuration = valueType('itemDuration', number({ min: 5, max: 240, step: 5, format: 'minutes' }));

const organization = entity(OrganizationId, {
  fields: {
    name: text({ required: true, unique: true }),
    description: longText(),
    address: group({ street: text(), zipCode: text(), city: text(), country: Country() }),
    website: url(),
    people: computed(number({ required: true })),
  },
});

const person = entity(PersonId, {
  fields: {
    name: text({ required: true }),
    email: email({ required: true }),
    organization: belongsTo(OrganizationId, { onDelete: 'clear' }),
    boards: computed(belongsTo(BoardId, { multiple: true })),
    roles: computed(Role({ multiple: true })),
  },
});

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

const membership = link(MembershipId, {
  between: { board: BoardId, person: PersonId },
  fields: {
    role: Role({ required: true, default: 'member' }),
    since: date({ readOnly: true }),
    organization: computed(belongsTo(OrganizationId)),
    email: computed(email()),
  },
  sort: 'role',
});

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

const document = entity(DocumentId, {
  fields: {
    meeting: belongsTo(MeetingId, { required: true, onDelete: 'cascade' }),
    file: file({ required: true }),
  },
});

const model = defineModel([organization, person, board, membership, meeting, agendaSection, agendaItem, document]);

const computedFields = [
  formulas(model, organization, {
    people: count(person, 'organization'),
  }),
  formulas(model, person, {
    boards: collect(membership, 'person', 'board'),
    roles: collect(membership, 'person', 'role'),
  }),
  formulas(model, board, {
    chair: first(membership, 'board', 'person', { where: { role: 'chair' } }),
    members: count(membership, 'board'),
    meetings: count(meeting, 'board'),
    nextMeeting: min(meeting, 'board', 'start', { where: { status: 'planned', start: fromToday } }),
  }),
  formulas(model, membership, {
    organization: through('person.organization'),
    email: through('person.email'),
  }),
  formulas(model, meeting, {
    duration: sum(agendaItem, 'meeting', 'duration'),
    end: derived(({ start, duration }) => start.add({ minutes: duration })),
    sections: count(agendaSection, 'meeting'),
    items: count(agendaItem, 'meeting'),
    documents: count(document, 'meeting'),
  }),
  formulas(model, agendaItem, {
    recorded: derived(({ minutes, decision }) => minutes !== undefined || decision !== undefined),
  }),
];

const searches = [
  search(model, person, ['name', 'email', 'organization.name']),
  search(model, meeting, ['title', 'board.name', 'location']),
  search(model, agendaItem, ['title', 'presenter.name', 'description', 'decision']),
];

const filters = [
  // The meetings of a person's boards.
  filter(
    model,
    meeting,
    'attendee',
    PersonId,
    ({ own, given }) => exists(membership, { board: own('board'), person: given }),
  ),
];

const choices = [
  choicesOf(model, membership, {
    person: ({ own, from }) => not(exists(membership, { person: own('id'), board: from('board') })),
  }),
  choicesOf(model, agendaItem, {
    section: ({ from }) => ({ meeting: from('meeting') }),
    presenter: ({ own, from }) => exists(membership, { person: own('id'), board: from('meeting.board') }),
  }),
];

const cancel = action(meeting, 'cancel', {
  params: { reason: longText({ required: true }) },
  when: ({ status }) => status.is === 'planned',
});

const markHeld = action(meeting, 'markHeld', { when: ({ status }) => status.is === 'planned' });

const approveMinutes = action(meeting, 'approveMinutes', {
  when: ({ status }) => status.is === 'held' && status.minutes === 'draft',
});

const recordMinutes = action(agendaItem, 'recordMinutes', {
  params: { minutes: longText(), decision: longText() },
});

const domain = defineDomain({
  model,
  timeZone: 'Europe/Berlin',
  formulas: computedFields,
  search: searches,
  filters,
  choices,
  checks: [
    check(meeting, 'notAtNight', ['title', 'start'], ({ start }) => start.hour >= 7),
  ],
  actions: [cancel, markHeld, approveMinutes, recordMinutes],
});
