import type { OrganizerSources } from '../../../../../picoui-demo-apps/src/main/organizer/app/sources.js';
import { calendarSourceOf } from './calendar.js';
import { contactSourceOf } from './contacts.js';
import { accountSourceOf, mailSourceOf } from './mail.js';
import type { Place } from './place.js';

export { sourcesOf };

/**
 * The organizer on Supabase: its mail is real, the user's accounts in the tenant, their servers asked through the
 * gateway (`mail.ts`); its address books and its calendars, with their events and tasks, are the user's own rows
 * in the tenant (`contacts.ts`, `calendar.ts`).
 */
function sourcesOf(place: Place): OrganizerSources {
  return {
    mail: mailSourceOf(place),
    accounts: accountSourceOf(place),
    contacts: contactSourceOf(place),
    calendar: calendarSourceOf(place),
  };
}
