export type {
  Account,
  AccountPasswords,
  AccountService,
  AccountSource,
  MailSecurity,
  MailServer,
  MailService,
  SyncedCollection,
  SyncService,
};
export { countText, newAccount, servicesOf, withService };

/** How the connection to a mail server is secured. */
type MailSecurity = 'tls' | 'starttls' | 'none';

/** A mail server and who signs in there. */
type MailServer = {
  host: string;
  /** `null`: not entered yet. */
  port: number | null;
  security: MailSecurity;
  user: string;
};

/** An account's mail: the server the messages come from (IMAP) and the one that sends them (SMTP). */
type MailService = {
  enabled: boolean;
  incoming: MailServer;
  outgoing: MailServer;
};

/** A calendar or an address book that the server has. */
type SyncedCollection = {
  id: string;
  name: string;
  /** A calendar's color. */
  color?: string;
  /** Whether it is synchronized. */
  enabled: boolean;
  /** It can only be read (a shared calendar, a company's directory). */
  readOnly?: boolean;
};

/** An account's calendars (CalDAV) or address books (CardDAV). */
type SyncService = {
  enabled: boolean;
  /** The server's address (`https://dav.example.com/calendars/alex/`). */
  url: string;
  user: string;
  /** What was found on the server. */
  collections: readonly SyncedCollection[];
};

/** What an account can be used for. */
type AccountService = 'mail' | 'calendars' | 'contacts';

/** An identity of the user at a provider, with up to three services. */
type Account = {
  id: string;
  /** The account's name in the app ("Work"). */
  name: string;
  /** The user's name as the recipients see it. */
  person: string;
  email: string;
  signature: string;
  /** New messages are written with it; one account is. */
  isDefault: boolean;
  mail: MailService;
  calendars: SyncService;
  contacts: SyncService;
};

/** The passwords of an account's mail servers; one left out stays as it is. */
type AccountPasswords = {
  incoming?: string;
  outgoing?: string;
};

/**
 * Where the accounts are kept, and what knows their servers. The app's host gives it; a function that fails
 * rejects with an `Error` whose message is for the user.
 */
type AccountSource = {
  /** What an account can be used for here; the settings of the other services are not shown. */
  readonly services: readonly AccountService[];
  /** The user's accounts, the default one first. */
  accounts(): Promise<readonly Account[]>;
  /** A new account, not saved yet, as its provider describes it; `found` false: nothing is known of it. */
  discover(person: string, email: string): Promise<{ account: Account; found: boolean }>;
  /** Keeps a new or a changed account. */
  save(account: Account, passwords: AccountPasswords): Promise<void>;
  remove(account: Account): Promise<void>;
  /** Signs in to the account's mail servers as the settings say, saved or not; rejects with what fails. */
  test(account: Account, passwords: AccountPasswords): Promise<void>;
};

const services: readonly AccountService[] = ['mail', 'calendars', 'contacts'];

/** The services an account is used for. */
const servicesOf = (account: Account): readonly AccountService[] =>
  services.filter((service) => account[service].enabled);

/** The account with a service switched on or off. */
const withService = (account: Account, service: AccountService, enabled: boolean): Account => ({
  ...account,
  [service]: { ...account[service], enabled },
});

/** How many of something a service has, in words: "2 calendars". */
const countText = (service: SyncService, one: string, many: string) =>
  `${service.collections.length} ${service.collections.length === 1 ? one : many}`;

/** A new account, not saved yet, with nothing known of its servers: the user enters them. */
function newAccount(person: string, email: string): Account {
  const noServer: MailServer = { host: '', port: null, security: 'tls', user: email };
  const noSync: SyncService = { enabled: false, url: '', user: email, collections: [] };

  return {
    id: crypto.randomUUID(),
    name: email.split('@')[1] ?? 'New account',
    person,
    email,
    signature: person,
    isDefault: false,
    mail: { enabled: true, incoming: noServer, outgoing: noServer },
    calendars: noSync,
    contacts: noSync,
  };
}
