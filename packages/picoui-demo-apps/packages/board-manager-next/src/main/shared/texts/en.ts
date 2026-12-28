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

  organizationAddressZipCode: 'ZIP code',
  organizationPeople: 'People',
  organizationPeopleSubtitle: ({ title }: { title: string }) => `The people of ${title}. A new one belongs to it.`,
  organizationDeleteNote: ({ people }: { people: number }, locale: string) =>
    people === 0 ? '' : `This leaves ${counted(people, 'person', 'people', locale)} without an organization.`,

  person: 'Member',
  personPlural: 'Members',
  personBoardsSubtitle: 'The boards of this member.',
  personMeetingsSubtitle: ({ title }: { title: string }) => `The meetings of the boards of ${title}, the latest first.`,
  personDeleteNote: ({ boards }: { boards: number }, locale: string) =>
    boards === 0 ? '' : `This also removes them from ${counted(boards, 'board', 'boards', locale)}.`,

  boardNextMeeting: 'Next meeting',
  boardMeetingsSubtitle: 'Open a meeting for its agenda, minutes and documents.',
  boardDeleteNote: ({ meetings }: { meetings: number }, locale: string) =>
    `The meetings (${number(meetings, locale)}), agendas, minutes and documents are deleted too.`,
  membershipSince: 'Member since',

  meetingEnd: 'End',
  meetingItems: 'Agenda items',
  meetingDeleteNote: 'The agenda, the minutes and the documents are deleted too.',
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

  documentUploadedAt: 'Uploaded',

  agendaItemDuration: 'Duration (minutes)',
  agendaItemMinutesHelp: 'What was presented and discussed.',
  agendaItemDecisionHelp: 'Leave it empty if nothing was decided.',
  agendaItemDeleteNote: 'The minutes are deleted too.',

  // The agenda.
  ownAgendaSubtitle: 'Drag items by their handle. Double click an item for its minutes.',
  ownAgendaSubtitleGrouped:
    'Drag items by their handle, also into another section. Double click an item for its minutes.',
  ownAgendaItem: 'Item',
  ownAgendaPresenter: 'Presenter',
  ownAgendaDuration: 'Duration',
  ownAgendaMinutes: 'Minutes',
  ownAgendaAddItem: 'Add item',
  ownAgendaOther: 'Other',
  ownAgendaDecision: ({ decision }: { decision: string }) => `Decision: ${decision}`,
  ownAgendaNoMinutes: 'No minutes recorded yet.',
  ownAgendaMinutesSaved: 'Minutes saved',
  ownMinutes: ({ count }: Count, locale: string) => `${number(count, locale)} min`,
  ownSections: 'Sections',
  ownSectionsManage: 'Manage sections',
  ownSectionsAdd: 'Add section',
  ownSectionsName: 'Name',
  ownSectionsNameEmpty: 'The name must not be empty.',
  ownSectionsNone: 'No sections',
  ownSectionsSaved: 'Sections saved',

  // The minutes as one document.
  ownMinutesTitle: ({ title }: { title: string }) => `Minutes of the ${title}`,
  ownMinutesMembers: ({ names }: { names: string }) => `Members: ${names}`,
  ownMinutesApproved: 'Approved',
  ownMinutesDraft: 'Draft: not approved yet',
  ownMinutesNone: '(No minutes.)',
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
  ownHomeNextMeetings: 'Next meetings',
  ownHomeNoPlanned: 'No planned meetings.',
  ownHomeToApprove: 'Minutes to approve',
  ownHomeAllApproved: 'All minutes are approved.',
  ownHomeOverdue: 'Overdue meetings',
  ownHomeOverdueHint: 'Planned, but the date has passed: held or cancelled?',
  ownHomeNoUpcoming: 'Boards without a planned meeting',
  ownHomeNoUpcomingHint: 'Nothing is planned for them.',
  ownHomeNoChair: 'Boards without a chair',
  ownHomeNoChairHint: 'No member has the role Chair.',
  ownHomeNoOrganization: 'People without an organization',
  ownHomeNoOrganizationHint: 'Not assigned to any organization.',
  ownHomeAllGood: 'Nothing to do.',
  ownHomeMore: ({ count }: Count, locale: string) => `and ${number(count, locale)} more`,
} as const satisfies AppTexts;
