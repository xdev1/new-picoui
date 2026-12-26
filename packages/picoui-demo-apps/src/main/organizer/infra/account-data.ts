import type { Account, MailServer, SyncedCollection } from '../domain/accounts.js';

export { accounts, discoveredAccount, manualAccount };

// The made-up accounts, and what a provider would answer for a new one.

const server = (host: string, port: number, user: string): MailServer => ({ host, port, security: 'tls', user });

const collection = (name: string, color?: string, more: Partial<SyncedCollection> = {}): SyncedCollection => ({
  id: name.toLowerCase().replaceAll(' ', '-'),
  name,
  enabled: true,
  ...(color === undefined ? {} : { color }),
  ...more,
});

const accounts: readonly Account[] = [
  {
    id: 'work',
    name: 'Work',
    person: 'Alex Morgan',
    email: 'alex.morgan@example.com',
    signature: 'Alex Morgan\nProduct manager',
    mail: {
      enabled: true,
      incoming: server('imap.example.com', 993, 'alex.morgan'),
      outgoing: server('smtp.example.com', 465, 'alex.morgan'),
    },
    calendars: {
      enabled: true,
      url: 'https://dav.example.com/calendars/alex.morgan/',
      user: 'alex.morgan',
      collections: [
        collection('Work', 'light-dark(#1c6fc4, #74c0fc)'),
        collection('Team', 'light-dark(#5f3dc4, #b197fc)', { readOnly: true }),
        collection('Holidays', 'light-dark(#c92a2a, #ff8787)', { readOnly: true }),
        collection('Meeting rooms', 'light-dark(#495057, #ced4da)', { enabled: false, readOnly: true }),
      ],
    },
    contacts: {
      enabled: true,
      url: 'https://dav.example.com/addressbooks/alex.morgan/',
      user: 'alex.morgan',
      collections: [collection('Work'), collection('Company directory', undefined, { readOnly: true })],
    },
  },
  {
    id: 'private',
    name: 'Private',
    person: 'Alex Morgan',
    email: 'alex@example.net',
    signature: 'Alex',
    mail: {
      enabled: true,
      incoming: server('imap.example.net', 993, 'alex@example.net'),
      outgoing: { ...server('smtp.example.net', 587, 'alex@example.net'), security: 'starttls' },
    },
    calendars: {
      enabled: true,
      url: 'https://cloud.example.net/dav/calendars/alex/',
      user: 'alex@example.net',
      collections: [
        collection('Personal', 'light-dark(#2b8a3e, #69db7c)'),
        collection('Family', 'light-dark(#d9480f, #ffa94d)'),
        collection('Birthdays', 'light-dark(#a61e8c, #f29fdc)', { readOnly: true }),
      ],
    },
    contacts: { enabled: false, url: '', user: '', collections: [] },
  },
];

/** A new account as its provider describes it: what a lookup by the address would find. */
function discoveredAccount(person: string, email: string): Account {
  const [user = '', domain = 'example.org'] = email.split('@');

  return {
    id: crypto.randomUUID(),
    name: domain,
    person,
    email,
    signature: person,
    mail: {
      enabled: true,
      incoming: server(`imap.${domain}`, 993, email),
      outgoing: server(`smtp.${domain}`, 465, email),
    },
    calendars: {
      enabled: true,
      url: `https://dav.${domain}/calendars/${user}/`,
      user: email,
      collections: [
        collection('Calendar', 'light-dark(#1c6fc4, #74c0fc)'),
        collection('Birthdays', 'light-dark(#a61e8c, #f29fdc)', { readOnly: true }),
      ],
    },
    contacts: {
      enabled: true,
      url: `https://dav.${domain}/addressbooks/${user}/`,
      user: email,
      collections: [collection('Contacts')],
    },
  };
}

/** A new account with nothing known of its servers: the user enters them. */
function manualAccount(person: string, email: string): Account {
  const noServer: MailServer = { host: '', port: null, security: 'tls', user: email };
  const noSync = { enabled: false, url: '', user: email, collections: [] };

  return {
    id: crypto.randomUUID(),
    name: email.split('@')[1] ?? 'New account',
    person,
    email,
    signature: person,
    mail: { enabled: true, incoming: noServer, outgoing: noServer },
    calendars: noSync,
    contacts: noSync,
  };
}
