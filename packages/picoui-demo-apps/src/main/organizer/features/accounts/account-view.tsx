import { Badge, Button, Heading, Tab, TabPanel, Tabs } from 'picoui/react';

import type { Account, AccountService } from '../../domain/accounts.js';
import { countText, servicesOf, withService } from '../../domain/accounts.js';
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
  /** Whether new messages are written with it. */
  isDefault: boolean;
  tab: AccountTab;
  onTabChange: (tab: AccountTab) => void;
  /** The user switched a service or one of its calendars or address books. */
  onChange: (account: Account) => void;
  onRemove: () => void;
  /** Something a server would do: its result as a text. */
  onDone: (message: string) => void;
};

// An account: who it is, what it is used for, and its settings, a tab per service.
function AccountView({ account, isDefault, tab, onTabChange, onChange, onRemove, onDone }: AccountViewProps) {
  const { name, email, mail, calendars, contacts } = account;
  const save = () => onDone('Settings saved');

  return (
    <article className="organizer__scroll">
      <header className="organizer__contact">
        <Avatar name={name} size="large" />
        <span className="organizer__person-text">
          <Heading level={2}>{name}</Heading>
          <span className="organizer__muted">{email}</span>
          <span className="organizer__badges">
            {servicesOf(account).map((service) => (
              <Badge key={service} appearance="tinted" tone="info">{serviceLabels[service]}</Badge>
            ))}
          </span>
        </span>
        <Button type="button" danger onClick={onRemove}>{appIcons.trash} Remove</Button>
      </header>
      <Tabs label="Account settings" value={tab} onChange={(value) => onTabChange(value as AccountTab)}>
        <Tab value="general">General</Tab>
        <Tab value="mail">{serviceLabels.mail}</Tab>
        <Tab value="calendars">{serviceLabels.calendars}</Tab>
        <Tab value="contacts">{serviceLabels.contacts}</Tab>
        <TabPanel value="general">
          <GeneralSettings account={account} isDefault={isDefault} onSave={save} />
        </TabPanel>
        <TabPanel value="mail">
          <MailSettings
            mail={mail}
            onToggle={(enabled) => onChange(withService(account, 'mail', enabled))}
            onTest={() => onDone(`Connected to ${mail.incoming.host} and ${mail.outgoing.host}`)}
            onSave={save}
          />
        </TabPanel>
        <TabPanel value="calendars">
          <SyncSettings
            service={calendars}
            texts={calendarTexts}
            onChange={(service) => onChange({ ...account, calendars: service })}
            onSearch={() => onDone(`${countText(calendars, 'calendar', 'calendars')} found`)}
            onTest={() => onDone('Connected to the calendar server')}
            onSave={save}
          />
        </TabPanel>
        <TabPanel value="contacts">
          <SyncSettings
            service={contacts}
            texts={contactTexts}
            onChange={(service) => onChange({ ...account, contacts: service })}
            onSearch={() => onDone(`${countText(contacts, 'address book', 'address books')} found`)}
            onTest={() => onDone('Connected to the contacts server')}
            onSave={save}
          />
        </TabPanel>
      </Tabs>
    </article>
  );
}
