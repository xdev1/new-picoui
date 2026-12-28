// The entities in app-kit's DSL (`../../../../app-kit/AGENTS.md`, "Entities", "Forms"). All in one file: they name each
// other.

import {
  belongsTo,
  boolean,
  choice,
  computed,
  count,
  date,
  dateTime,
  email,
  entity,
  fields,
  group,
  link,
  longText,
  number,
  text,
  url,
} from 'app-kit';

import { countries, countryName } from './countries.js';

export { agendaItem, agendaSection, board, document, meeting, membership, organization, person, roles };

// A choice sorts by the order of its values: the chair first.
const roles = ['chair', 'viceChair', 'secretary', 'member'] as const;

const address = fields({
  street: text(),
  zipCode: text(),
  city: text(),
  country: choice(countries, { label: countryName }),
});

const organization = entity('organization', {
  fields: {
    name: text({ required: true, unique: true }),
    description: longText({ rows: 3 }),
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
    // Computed (the app's `rules`), of any field type: links to the boards, the roles as a choice.
    boards: computed(belongsTo(() => board, { multiple: true })),
    roles: computed(choice(roles, { multiple: true })),
  },
  // Filters besides the fields (the app's `rules`): who is not on a board yet.
  filters: {
    notOnBoard: belongsTo(() => board),
  },
  search: ['name', 'email', 'organization'],
  title: 'name',
});

const board = entity('board', {
  fields: {
    name: text({ required: true }),
    description: longText({ rows: 3 }),
    chair: computed(belongsTo(() => person)),
    members: count(() => membership, 'board'),
    meetings: count(() => meeting, 'board'),
    nextMeeting: computed(dateTime()),
  },
  title: 'name',
});

const membership = link('membership', {
  between: { board: () => board, person: () => person },
  fields: {
    role: choice(roles, { required: true, default: 'member' }),
    since: date({ readOnly: true }),
    // The person's.
    organization: computed(belongsTo(() => organization)),
    email: computed(email()),
  },
  sort: 'role',
  // Nobody is on a board twice.
  among: {
    person: (values) => (values.board === undefined ? {} : { notOnBoard: values.board }),
  },
});

const meeting = entity('meeting', {
  fields: {
    board: belongsTo(() => board, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    start: dateTime({ required: true }),
    location: text({ default: 'Board room, headquarters' }),
    // A choice with tones: a badge in the column and on the record page.
    status: choice(['planned', 'held', 'cancelled'], {
      readOnly: true,
      default: 'planned',
      tones: { planned: 'info', held: 'success', cancelled: 'neutral' },
    }),
    minutesApproved: boolean({ readOnly: true }),
    // Only a held meeting has minutes: a draft until they are approved.
    minutes: computed(choice(['draft', 'approved'], { tones: { draft: 'warning', approved: 'success' } })),
    // The sum of its items', and when it ends by it.
    duration: computed(number({ format: 'minutes' })),
    end: computed(dateTime()),
    sections: count(() => agendaSection, 'meeting'),
    items: count(() => agendaItem, 'meeting'),
    documents: count(() => document, 'meeting'),
  },
  // The meetings of a person's boards.
  filters: {
    attendee: belongsTo(() => person),
  },
  search: ['title', 'board', 'location'],
  title: 'title',
});

const agendaSection = entity('agendaSection', {
  fields: {
    meeting: belongsTo(() => meeting, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
  },
  title: 'title',
  // An order of their own within their meeting (a position the backend keeps).
  order: 'meeting',
});

const agendaItem = entity('agendaItem', {
  fields: {
    meeting: belongsTo(() => meeting, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    section: belongsTo(() => agendaSection, { onDelete: 'clear' }),
    presenter: belongsTo(() => person, { onDelete: 'clear' }),
    duration: number({ required: true, min: 5, max: 240, step: 5, default: 15, format: 'minutes' }),
    description: longText({ rows: 3 }),
    // Recorded by an action of their own.
    minutes: longText({ readOnly: true }),
    decision: longText({ readOnly: true }),
    recorded: computed(boolean()),
  },
  title: 'title',
  search: ['title', 'presenter', 'description', 'decision'],
  order: 'meeting',
  // Choices of records limited by the record's values: a section of its meeting, a member of its meeting's board.
  among: {
    section: (values) => ({ meeting: values.meeting }),
    presenter: async (values, { get }) =>
      values.meeting === undefined ? {} : { boards: [(await get(meeting, values.meeting)).board] },
  },
});

// A record that is a file: its name and the file, through the files' port.
const document = entity('document', {
  file: true,
  fields: {
    meeting: belongsTo(() => meeting, { required: true, onDelete: 'cascade' }),
  },
  title: 'name',
});
