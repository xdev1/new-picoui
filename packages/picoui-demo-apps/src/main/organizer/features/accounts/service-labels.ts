import type { AccountService } from '../../domain/accounts.js';

export { serviceLabels };

/** The services' names. */
const serviceLabels = {
  mail: 'Mail',
  calendars: 'Calendars',
  contacts: 'Contacts',
} as const satisfies Record<AccountService, string>;
