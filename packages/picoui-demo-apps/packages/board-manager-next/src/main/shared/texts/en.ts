import type { AppTexts } from 'app-kit';

export { en };

const number = (value: number, locale: string) => new Intl.NumberFormat(locale).format(value);

const counted = (count: number, one: string, many: string, locale: string) =>
  `${number(count, locale)} ${count === 1 ? one : many}`;

type Count = { count: number };

// The app's English texts, the master of its translations (app-kit's keys: `AppTexts`; `own…`: the app's own
// components'). A label that is its field's name made readable ("Zip code") needs none.
const en = {
  // The lists' subtitles.
  boardsSubtitle: 'The boards and committees. Open one for its meetings and members.',
  meetingsSubtitle: 'The meetings of all boards, the latest first. Filter by board, status or date.',
  membersSubtitle:
    'Everyone who can be on a board. Add them to a board, or remove them from one, on the page of the board.',
  organizationsSubtitle: 'The organizations the members belong to. Open one for its address and its people.',

  organizationPeopleSubtitle: ({ title }: { title: string }) => `The people of ${title}. A new one belongs to it.`,
  organizationDeleteNote: ({ people }: { people: number }, locale: string) =>
    people === 0 ? '' : `This leaves ${counted(people, 'person', 'people', locale)} without an organization.`,

  person: 'Member',
  personPlural: 'Members',
  personBoardsSubtitle: 'The boards of this member.',
  personMeetingsSubtitle: ({ title }: { title: string }) => `The meetings of the boards of ${title}, the latest first.`,
  personDeleteNote: ({ boards }: { boards: number }, locale: string) =>
    boards === 0 ? '' : `This also removes them from ${counted(boards, 'board', 'boards', locale)}.`,

  boardMeetingsSubtitle: 'Open a meeting for its agenda, minutes and documents.',
  boardDeleteNote: ({ meetings }: { meetings: number }, locale: string) =>
    `The meetings (${number(meetings, locale)}), agendas, minutes and documents are deleted too.`,

  meetingEnd: 'End',
  meetingItems: 'Agenda items',
  meetingDeleteNote: 'The agenda, the minutes and the documents are deleted too.',
  meetingAgenda: 'Agenda',
  meetingAgendaSubtitle: 'Drag items by their handle, also into another section. Double click an item for its minutes.',
  meetingDocumentsSubtitle:
    'The files for this meeting: reports, proposals, presentations. Double click one to download it.',
  meetingCancel: 'Cancel meeting',
  meetingCancelQuestion: ({ title }: { title: string }) => `Cancel "${title}"?`,
  meetingCancelDone: ({ title }: { title: string }) => `"${title}" cancelled`,
  meetingCancelKeep: 'Keep',
  meetingMarkHeld: 'Mark as held',
  meetingMarkHeldQuestion: ({ title }: { title: string }) =>
    `Mark "${title}" as held?\nThen its minutes can be approved.`,
  meetingMarkHeldDone: ({ title }: { title: string }) => `"${title}" held`,
  meetingApproveMinutes: 'Approve minutes',
  meetingApproveMinutesQuestion: ({ title }: { title: string }) =>
    `Approve the minutes of "${title}"?\nThey are final then.`,
  meetingApproveMinutesDone: 'Minutes approved',

  agendaSection: 'Section',
  agendaSectionPlural: 'Sections',
  agendaSectionDeleteNote: 'Its items stay in the agenda.',
  agendaItemDuration: 'Duration',
  agendaItemRecorded: 'Minutes',
  agendaItemMinutesHelp: 'What was presented and discussed.',
  agendaItemDecisionHelp: 'Leave it empty if nothing was decided.',
  agendaItemDeleteNote: 'The minutes are deleted too.',

  // Several forms' dialogs.
  save: 'Save',
  add: 'Add',
  close: 'Close',

  // The meetings' table and form.
  meetings: 'Meetings',
  newMeeting: 'New meeting',
  overview: 'Overview',
  schedule: 'Schedule',
  state: 'State',
  board: 'Board',
  title: 'Title',
  start: 'Start',
  end: 'End',
  location: 'Location',
  status: 'Status',
  minutes: 'Minutes',
  agenda: 'Agenda',
  agendaItems: 'Agenda items',
  sections: 'Sections',
  documents: 'Documents',

  // A meeting's agenda.
  presenter: 'Presenter',
  duration: 'Duration',
  section: 'Section',
  decision: 'Decision',
  newAgendaItem: 'New agenda item',
  editAgendaItem: 'Edit agenda item',
  newSection: 'New section',
  editSection: 'Edit section',

  // A meeting's documents.
  type: 'Type',
  size: 'Size',
  uploadedBy: 'Uploaded by',
  uploadedAt: 'Uploaded',
  editDocument: 'Rename document',

  // The boards' table and form.
  newBoard: 'New board',
  chair: 'Chair',
  nextMeeting: 'Next meeting',

  // The members' table and form.
  members: 'Members',
  newMember: 'New member',
  email: 'Email',
  organization: 'Organization',
  boards: 'Boards',
  roles: 'Roles',

  // Who is on which board.
  membership: 'Membership',
  role: 'Role',
  since: 'Member since',
  addMember: 'Add member',
  addBoard: 'Add board',
  editMembership: 'Edit membership',

  // The organizations' table and form.
  organizations: 'Organizations',
  newOrganization: 'New organization',
  name: 'Name',
  description: 'Description',
  website: 'Website',
  address: 'Address',
  street: 'Street',
  zipCode: 'ZIP code',
  city: 'City',
  country: 'Country',
  people: 'People',

  // The minutes as one document.
  ownMinutesTitle: ({ title }: { title: string }) => `Minutes of the ${title}`,
  ownMinutesMembers: ({ names }: { names: string }) => `Members: ${names}`,
  ownMinutesApproved: 'Approved',
  ownMinutesDraft: 'Draft: not approved yet',
  ownMinutesCancelled: 'The meeting was cancelled: there are no minutes.',
  ownMinutesPlanned: 'The minutes are recorded per agenda item ("Minutes" in the agenda), during or after the meeting.',

  // The start page.
  ownHomeTitle: 'Overview',
  ownHomeIntro:
    'Boards and committees, their meetings, agendas and minutes. All data is made up and lives in this page only.',
  ownHomeBoards: ({ count }: Count, locale: string) =>
    counted(count, 'board or committee', 'boards and committees', locale),
  ownHomeMeetings: ({ planned, total }: { planned: number; total: number }, locale: string) =>
    `${number(planned, locale)} planned, ${number(total, locale)} in all`,
  ownHomePeople: ({ count }: Count, locale: string) => counted(count, 'person', 'people', locale),
  ownHomeOrganizations: ({ count }: Count, locale: string) => counted(count, 'organization', 'organizations', locale),
  ownHomeUpNext: 'Up next',
  ownHomeAttention: 'Attention',

  // Its cards.
  meetingUpcoming: 'Next meetings',
  meetingUpcomingEmpty: 'No planned meetings.',
  meetingToApprove: 'Minutes to approve',
  meetingToApproveEmpty: 'All minutes are approved.',
  meetingOverdue: 'Overdue meetings',
  meetingOverdueHelp: 'Planned, but the date has passed: held or cancelled?',
  meetingOverdueEmpty: 'Nothing to do.',
  boardNothingPlanned: 'Boards without a planned meeting',
  boardNothingPlannedHelp: 'Nothing is planned for them.',
  boardNothingPlannedEmpty: 'Nothing to do.',
  boardNoChair: 'Boards without a chair',
  boardNoChairHelp: 'No member has the role Chair.',
  boardNoChairEmpty: 'Nothing to do.',
  personNoOrganization: 'People without an organization',
  personNoOrganizationHelp: 'Not assigned to any organization.',
  personNoOrganizationEmpty: 'Nothing to do.',
} as const satisfies AppTexts;
