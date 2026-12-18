import type { AppTexts } from 'app-kit';

export { en };

// The app's English texts, the master of its translations (app-kit's keys: `AppTexts`). A label that is its field's
// name made readable ("Zip code") needs none.
const en = {
  personPlural: 'Members',
  agendaItemPlural: 'Agenda items',
  agendaSectionPlural: 'Agenda sections',
  organizationAddressCountryAt: 'Austria',
  organizationAddressCountryCh: 'Switzerland',
  organizationAddressCountryDe: 'Germany',
  organizationAddressCountryFr: 'France',
  organizationAddressCountryGb: 'United Kingdom',
  organizationAddressCountryNl: 'Netherlands',
  organizationAddressCountryUs: 'United States',
  organizationPeople: 'Members',
  personEmail: 'Email',
  meetingStart: 'Starts',
  meetingItems: 'Agenda items',
  meetingMinutesApproved: 'Minutes approved',
  meetingCancel: 'Cancel meeting',
  meetingMarkHeld: 'Mark as held',
  meetingApproveMinutes: 'Approve minutes',
  meetingStatusCancelled: 'Cancelled',
  meetingMinutesNone: 'None',
  agendaItemDuration: 'Duration (minutes)',
  agendaItemRecordMinutes: 'Record minutes',
  boardNextMeeting: 'Next meeting',
  personMeetings: 'Meetings',
} as const satisfies AppTexts;
