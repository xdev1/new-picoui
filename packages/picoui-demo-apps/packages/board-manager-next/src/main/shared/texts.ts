import type { ValueOf } from 'domain-spec';

import type { Role } from '../domain/values.js';

export { countryName, dateTimeText, minutesNames, minutesTones, roleNames, statusNames, statusTones, texts };

// The app's texts: English only.
const texts = {
  save: 'Save',
  add: 'Add',
  close: 'Close',
  name: 'Name',
  description: 'Description',
  overview: 'Overview',

  homeSubtitle:
    'Boards and committees, their meetings, agendas and minutes. All data is made up and lives in this page only.',
  boardCount: (count: number) => count === 1 ? '1 board or committee' : `${count} boards and committees`,
  meetingCount: (planned: number, total: number) => `${planned} planned, ${total} in all`,
  personCount: (count: number) => count === 1 ? '1 person' : `${count} people`,
  organizationCount: (count: number) => count === 1 ? '1 organization' : `${count} organizations`,
  upNext: 'Up next',
  nextMeetings: 'Next meetings',
  noNextMeetings: 'No planned meetings.',
  minutesToApprove: 'Minutes to approve',
  noMinutesToApprove: 'All minutes are approved.',
  attention: 'Attention',
  nothingToDo: 'Nothing to do.',
  overdueMeetings: 'Overdue meetings',
  overdueMeetingsHelp: 'Planned, but the date has passed: held or cancelled?',
  boardsWithoutMeeting: 'Boards without a planned meeting',
  boardsWithoutMeetingHelp: 'Nothing is planned for them.',
  boardsWithoutChair: 'Boards without a chair',
  boardsWithoutChairHelp: 'No member has the role Chair.',
  membersWithoutOrganization: 'Members without an organization',
  membersWithoutOrganizationHelp: 'Not assigned to any organization.',

  organizations: 'Organizations',
  organizationsSubtitle: 'The organizations the members belong to. Open one for its address and its people.',
  newOrganization: 'New organization',
  website: 'Website',
  address: 'Address',
  street: 'Street',
  zipCode: 'ZIP code',
  city: 'City',
  country: 'Country',
  people: 'People',

  members: 'Members',
  membersSubtitle:
    'Everyone who can be on a board. Add them to a board, or remove them from one, on the page of the board.',
  newMember: 'New member',
  email: 'Email',
  organization: 'Organization',
  roles: 'Roles',

  boards: 'Boards',
  boardsSubtitle: 'The boards and committees. Open one for its meetings and members.',
  newBoard: 'New board',
  chair: 'Chair',
  nextMeeting: 'Next meeting',
  boardMeetingsSubtitle: 'Open a meeting for its agenda, minutes and documents.',
  addMember: 'Add member',
  deleteBoard: (name: string, meetings: number) =>
    meetings === 0
      ? `Delete "${name}"?`
      : `Delete "${name}" with its ${meetings === 1 ? 'meeting' : `${meetings} meetings`}?`,
  deleteBoards: (boards: readonly { readonly name: string; readonly meetings: number }[]): string => {
    const [first] = boards;
    const meetings = boards.reduce((sum, each) => sum + each.meetings, 0);

    if (boards.length === 1 && first !== undefined) {
      return texts.deleteBoard(first.name, meetings);
    }

    return meetings === 0
      ? `Delete ${boards.length} boards?`
      : `Delete ${boards.length} boards with their ${meetings === 1 ? 'meeting' : `${meetings} meetings`}?`;
  },
  memberBoardsSubtitle: 'The boards of this member.',
  board: 'Board',
  person: 'Member',
  role: 'Role',
  since: 'Member since',
  membership: 'Membership',
  addBoard: 'Add board',
  editMembership: 'Edit membership',

  meetings: 'Meetings',
  meetingsSubtitle: 'The meetings of all boards, the latest first. Filter by board, status or date.',
  newMeeting: 'New meeting',
  deleteMeeting: (title: string) => `Delete "${title}" with its agenda, minutes and documents?`,
  deleteMeetings: (meetings: readonly { readonly title: string }[]): string => {
    const [first] = meetings;

    return meetings.length === 1 && first !== undefined
      ? texts.deleteMeeting(first.title)
      : `Delete ${meetings.length} meetings with their agendas, minutes and documents?`;
  },
  memberMeetingsSubtitle: 'The meetings of the boards of this member, the latest first.',
  start: 'Start',
  title: 'Title',
  location: 'Location',
  status: 'Status',
  minutes: 'Minutes',
  agendaItems: 'Agenda items',
  documents: 'Documents',
  schedule: 'Schedule',
  end: 'End',
  state: 'State',
  reason: 'Reason',
  sections: 'Sections',

  cancelMeeting: 'Cancel meeting',
  cancelQuestion: (title: string) => `Cancel "${title}"?`,
  meetingCancelled: (title: string) => `"${title}" cancelled`,
  keep: 'Keep',
  markHeld: 'Mark as held',
  markHeldQuestion: (title: string) => `Mark "${title}" as held?`,
  markHeldNote: 'Then its minutes can be approved.',
  markedHeld: (title: string) => `"${title}" held`,
  approveMinutes: 'Approve minutes',
  approveQuestion: (title: string) => `Approve the minutes of "${title}"?`,
  approveNote: 'They are final then.',
  approved: 'Minutes approved',

  agenda: 'Agenda',
  agendaSubtitle: 'Double click an item for its minutes.',
  presenter: 'Presenter',
  duration: 'Duration',
  section: 'Section',
  decision: 'Decision',
  newAgendaItem: 'New agenda item',
  editAgendaItem: 'Edit agenda item',
  newSection: 'New section',
  editSection: 'Edit section',
  minutesHelp: 'What was presented and discussed.',
  decisionHelp: 'Leave it empty if nothing was decided.',

  minutesOf: (title: string) => `Minutes of the ${title}`,
  minutesMembers: (names: string) => `Members: ${names}`,
  minutesDraft: 'Draft: not approved yet',
  minutesCancelled: 'The meeting was cancelled: there are no minutes.',
  minutesPlanned: 'The minutes are recorded per agenda item ("Minutes" in the agenda), during or after the meeting.',
  otherItems: 'Other',

  documentsSubtitle: 'The files for this meeting: reports, proposals, presentations. Double click one to download it.',
  type: 'Type',
  size: 'Size',
  uploadedBy: 'Uploaded by',
  uploadedAt: 'Uploaded',
  uploadDocuments: 'Upload documents',
  renameDocument: 'Rename document',
  download: 'Download',
  noContent: 'There is no content behind this file.',
} as const;

const roleNames: Readonly<Record<ValueOf<typeof Role>, string>> = {
  chair: 'Chair',
  viceChair: 'Vice chair',
  secretary: 'Secretary',
  member: 'Member',
};

const statusNames = {
  planned: 'Planned',
  held: 'Held',
  cancelled: 'Cancelled',
} as const;

const minutesNames = {
  draft: 'Draft',
  approved: 'Approved',
} as const;

// The colors of their badges.
const statusTones = { planned: 'info', held: 'success', cancelled: 'neutral' } as const;
const minutesTones = { draft: 'warning', approved: 'success' } as const;

const countryNames = new Intl.DisplayNames(['en-US'], { type: 'region' });

/** A country's name by its code. */
const countryName = (code: string): string => countryNames.of(code) ?? code;

/** A date with its time: "Dec 4, 2026, 2:30 PM". */
const dateTimeText = (time: Temporal.PlainDateTime): string =>
  time.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
