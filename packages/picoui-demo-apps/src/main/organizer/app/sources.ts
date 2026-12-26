import { createContext, use } from 'react';

import type { AccountSource } from '../domain/accounts.js';
import type { CalendarSource } from '../domain/calendar.js';
import type { ContactSource } from '../domain/contacts.js';
import type { MailSource } from '../domain/mail.js';

export type { OrganizerSources };
export { SourcesContext, useAccountSource, useCalendarSource, useContactSource, useMailSource };

/** Where the app's data is, given by its host. */
type OrganizerSources = {
  mail: MailSource;
  accounts: AccountSource;
  contacts: ContactSource;
  calendar: CalendarSource;
};

const SourcesContext = createContext<OrganizerSources | undefined>(undefined);

function useSources(): OrganizerSources {
  const sources = use(SourcesContext);

  if (sources === undefined) {
    throw new Error('The organizer\'s sources are missing: this component is outside the app.');
  }

  return sources;
}

const useMailSource = () => useSources().mail;
const useAccountSource = () => useSources().accounts;
const useContactSource = () => useSources().contacts;
const useCalendarSource = () => useSources().calendar;
