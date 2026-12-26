import { createContext, use } from 'react';

import type { AccountSource } from '../domain/accounts.js';
import type { MailSource } from '../domain/mail.js';

export type { OrganizerSources };
export { SourcesContext, useAccountSource, useMailSource };

/** Where the app's data is, given by its host. */
type OrganizerSources = {
  mail: MailSource;
  accounts: AccountSource;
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
