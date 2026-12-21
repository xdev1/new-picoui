// The whole board manager in app-kit's DSL (`../../app-kit/AGENTS.md`, "Entities", "Forms", "Actions"). `OWN:` marks
// what stays a component of the app's.

import {
  action,
  belongsTo,
  boolean,
  choice,
  computed,
  count,
  date,
  dateTime,
  defineApp,
  email,
  entity,
  entityModule,
  fields,
  group,
  link,
  listOf,
  longText,
  number,
  page,
  text,
  url,
} from 'app-kit';

import { countries } from './countries.js';
import { HomePage } from './home-page.js';
import { en } from './texts/en.js';

export {
  agendaItem,
  agendaSection,
  app,
  approveMinutes,
  board,
  cancel,
  document,
  markHeld,
  meeting,
  membership,
  organization,
  person,
  recordMinutes,
  roles,
};

// A choice sorts by the order of its values: the chair first.
const roles = ['chair', 'viceChair', 'secretary', 'member'] as const;

const address = fields({
  street: text(),
  zipCode: text(),
  city: text(),
  country: choice(countries),
});

const organization = entity('organization', {
  fields: {
    name: text({ required: true, unique: true }),
    description: longText(),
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
    // Computed by the backend, of any field type: links to the boards, the roles as a choice.
    boards: computed(belongsTo(() => board, { multiple: true })),
    roles: computed(choice(roles, { multiple: true })),
  },
  title: 'name',
});

const board = entity('board', {
  fields: {
    name: text({ required: true }),
    description: longText(),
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
    role: choice(roles, { required: true }),
    since: date(),
  },
  sort: 'role',
});

const meeting = entity('meeting', {
  fields: {
    board: belongsTo(() => board, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    start: dateTime({ required: true }),
    location: text(),
    // A choice with tones: a badge in the column and on the record page.
    status: choice(['planned', 'held', 'cancelled'], {
      readOnly: true,
      default: 'planned',
      tones: { planned: 'info', held: 'success', cancelled: 'neutral' },
    }),
    minutesApproved: boolean({ readOnly: true }),
    minutes: computed(choice(['none', 'draft', 'approved'], { tones: { draft: 'warning', approved: 'success' } })),
    items: count(() => agendaItem, 'meeting'),
    documents: count(() => document, 'meeting'),
  },
  // A filter the backend knows besides the fields: the meetings of a person's boards.
  filters: {
    attendee: belongsTo(() => person),
  },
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
    section: belongsTo(() => agendaSection, { onDelete: 'clear' }),
    title: text({ required: true }),
    presenter: belongsTo(() => person, { onDelete: 'clear' }),
    duration: number({ required: true, min: 5, max: 240, step: 5, default: 15 }),
    description: longText(),
    minutes: longText(),
    decision: longText(),
  },
  title: 'title',
  order: 'meeting',
  // Choices of records limited by the record's values: a section of its meeting, a member of its meeting's board.
  among: {
    section: (values) => ({ meeting: values.meeting }),
    presenter: async (values, { get }) =>
      values.meeting === undefined ? {} : { boards: [(await get(meeting, values.meeting)).board] },
  },
  // OWN (later): sections and items in one order, numbered (2, 2.1), dragged, "Record minutes": the agenda tab.
});

// A record that is a file: its name and the file, through the files' port.
const document = entity('document', {
  file: true,
  fields: {
    meeting: belongsTo(() => meeting, { required: true, onDelete: 'cascade' }),
  },
  title: 'name',
});

const cancel = action(meeting, 'cancel', {
  confirm: 'critical',
  when: (m) => m.status === 'planned',
});

const markHeld = action(meeting, 'markHeld', {
  confirm: true,
  when: (m) => m.status === 'planned',
});

const approveMinutes = action(meeting, 'approveMinutes', {
  confirm: true,
  when: (m) => m.status === 'held' && !m.minutesApproved,
});

// The agenda tab's (OWN, later): a row action of its own table.
const recordMinutes = action(agendaItem, 'recordMinutes', {
  params: fields({ minutes: longText(), decision: longText() }),
});

const app = defineApp({
  title: 'Board manager',
  // OWN: what needs a look, from several lists.
  home: page(HomePage),
  texts: en,
  modules: {
    boards: entityModule(board, {
      list: {
        columns: ['name', 'description', 'chair', 'members', 'meetings', 'nextMeeting'],
        hidden: ['description'],
        sort: 'name',
      },
      form: ['name', 'description'],
      // The tabs "Meetings" (`meeting.board`; "New" there sets the board) and "Members" (the link) follow from the
      // relations.
    }),
    meetings: entityModule(meeting, {
      list: {
        columns: ['start', 'title', 'board', 'location', 'status', 'minutes', 'items', 'documents'],
        hidden: ['documents'],
        sort: { start: 'desc' },
      },
      form: ['board', 'title', ['start', 'location']],
      // The tabs of the agenda's sections and items and of the documents follow from the relations.
      page: { actions: [cancel, markHeld, approveMinutes] },
    }),
    members: entityModule(person, {
      list: { columns: ['name', 'email', 'organization', 'boards', 'roles'], sort: 'name' },
      form: ['name', 'email', 'organization'],
      // The tab "Boards" follows from the link; "Meetings" is a list by the meetings' filter.
      page: { tabs: { meetings: listOf(meeting, (p) => ({ attendee: p.id })) } },
    }),
    organizations: entityModule(organization, {
      list: {
        columns: ['name', 'description', 'address.city', 'address.country', 'website', 'people'],
        hidden: ['description'],
        sort: 'name',
      },
      form: ['name', 'description', 'address', 'website'],
    }),
  },
});
