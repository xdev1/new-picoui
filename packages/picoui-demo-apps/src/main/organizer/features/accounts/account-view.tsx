import { Badge, Button, Heading, Tab, TabPanel, Tabs } from 'picoui/react';

import type { Account, AccountPasswords, AccountService } from '../../domain/accounts.js';
import { countText, servicesOf } from '../../domain/accounts.js';
import { Avatar } from '../../shared/avatar.js';
import { appIcons } from '../../shared/icons.js';
import { GeneralSettings } from './general-settings.js';
import { MailSettings } from './mail-settings.js';
import { serviceLabels } from './service-labels.js';
import type { SyncTexts } from './sync-settings.js';
import { SyncSettings } from './sync-settings.js';

export type { AccountTab };
export { AccountView };

/** A tab of an account's settings. */
type AccountTab = 'general' | AccountService;

const calendarTexts: SyncTexts = {
  enable: 'Synchronize calendars',
  server: 'Server (CalDAV)',
  found: 'Calendars on the server',
  none: 'No calendars found yet. Enter the server, then search again.',
};

const contactTexts: SyncTexts = {
  enable: 'Synchronize contacts',
  server: 'Server (CardDAV)',
  found: 'Address books on the server',
  none: 'No address books found yet. Enter the server, then search again.',
};

type AccountViewProps = {
  account: Account;
  /** What an account can be used for here: a tab each. */
  services: readonly AccountService[];
  tab: AccountTab;
  onTabChange: (tab: AccountTab) => void;
  /** The user saves the account as it is given, with the passwords that were entered. */
  onSave: (account: Account, passwords?: AccountPasswords) => void;
  /** Signs in to the mail servers of the account as it is given. */
  onTest: (account: Account, passwords: AccountPasswords) => void;
  onRemove: () => void;
  /** Something a server of calendars or contacts would do: its result as a text. */
  onDone: (message: string) => void;
};

// An account: who it is, what it is used for, and its settings, a tab per service.
function AccountView({ account, services, tab, onTabChange, onSave, onTest, onRemove, onDone }: AccountViewProps) {
  const { name, email, mail, calendars, contacts } = account;
  const used = servicesOf(account).filter((service) => services.includes(service));
  const shown = tab === 'general' || services.includes(tab) ? tab : 'general';

  return (
    <article className="organizer__scroll">
      <header className="organizer__contact">
        <Avatar name={name} size="large" />
        <span className="organizer__person-text">
          <Heading level={2}>{name}</Heading>
          <span className="organizer__muted">{email}</span>
          <span className="organizer__badges">
            {account.isDefault && <Badge appearance="tinted">Default</Badge>}
            {used.map((service) => <Badge key={service} appearance="tinted" tone="info">{serviceLabels[service]}
            </Badge>)}
          </span>
        </span>
        <Button type="button" danger onClick={onRemove}>{appIcons.trash} Remove</Button>
      </header>
      <Tabs label="Account settings" value={shown} onChange={(value) => onTabChange(value as AccountTab)}>
        <Tab value="general">General</Tab>
        {services.map((service) => <Tab key={service} value={service}>{serviceLabels[service]}</Tab>)}
        <TabPanel value="general">
          <GeneralSettings account={account} onSave={onSave} />
        </TabPanel>
        {services.includes('mail') && (
          <TabPanel value="mail">
            <MailSettings
              mail={mail}
              onTest={(tested, passwords) => onTest({ ...account, mail: tested }, passwords)}
              onSave={(saved, passwords) => onSave({ ...account, mail: saved }, passwords)}
            />
          </TabPanel>
        )}
        {services.includes('calendars') && (
          <TabPanel value="calendars">
            <SyncSettings
              service={calendars}
              texts={calendarTexts}
              onChange={(service) => onSave({ ...account, calendars: service })}
              onSearch={() => onDone(`${countText(calendars, 'calendar', 'calendars')} found`)}
              onTest={() => onDone('Connected to the calendar server')}
              onSave={() => onDone('Settings saved')}
            />
          </TabPanel>
        )}
        {services.includes('contacts') && (
          <TabPanel value="contacts">
            <SyncSettings
              service={contacts}
              texts={contactTexts}
              onChange={(service) => onSave({ ...account, contacts: service })}
              onSearch={() => onDone(`${countText(contacts, 'address book', 'address books')} found`)}
              onTest={() => onDone('Connected to the contacts server')}
              onSave={() => onDone('Settings saved')}
            />
          </TabPanel>
        )}
      </Tabs>
    </article>
  );
}
