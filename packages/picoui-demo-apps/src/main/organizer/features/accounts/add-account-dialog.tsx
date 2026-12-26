import { useState } from 'react';

import { Alert, Button, Dialog, EmailField, FormLayout, PasswordField, Stack, Switch, TextField } from 'picoui/react';

import type { Account, AccountService } from '../../domain/accounts.js';
import { countText, servicesOf, withService } from '../../domain/accounts.js';
import { discoveredAccount, manualAccount } from '../../infra/account-data.js';
import { serviceLabels } from './service-labels.js';

export { AddAccountDialog };

/** What was found of a service at the provider, below its switch. */
const foundOf = (account: Account): Record<AccountService, string> => ({
  mail: `IMAP ${account.mail.incoming.host} · SMTP ${account.mail.outgoing.host}`,
  calendars: `CalDAV · ${countText(account.calendars, 'calendar', 'calendars')}`,
  contacts: `CardDAV · ${countText(account.contacts, 'address book', 'address books')}`,
});

type AddAccountDialogProps = {
  open: boolean;
  onClose: () => void;
  /** The new account; `manual`: nothing is known of its servers, the user enters them. */
  onAdd: (account: Account, manual: boolean) => void;
};

// A new account in two steps: who the user is, then what the provider offers, each service to switch off.
function AddAccountDialog({ open, onClose, onAdd }: AddAccountDialogProps) {
  const [person, setPerson] = useState('Alex Morgan');
  const [email, setEmail] = useState('alex@example.org');
  // The account as its provider describes it, once it was looked up: the second step.
  const [found, setFound] = useState<Account>();
  const close = () => {
    setFound(undefined);
    onClose();
  };
  const add = (account: Account, manual: boolean) => {
    close();
    onAdd(account, manual);
  };

  return (
    <Dialog
      open={open}
      heading="Add account"
      subheading={found === undefined ? 'Step 1 of 2: your address' : 'Step 2 of 2: what to use'}
      onToggle={(shown) => !shown && close()}
      footer={found === undefined
        ? (
          <>
            <Button type="button" variant="link" onClick={() => add(manualAccount(person, email), true)}>
              Manual setup
            </Button>
            <Button type="button" onClick={close}>Cancel</Button>
            <Button type="button" variant="primary" onClick={() => setFound(discoveredAccount(person, email))}>
              Continue
            </Button>
          </>
        )
        : (
          <>
            <Button type="button" onClick={() => setFound(undefined)}>Back</Button>
            <Button
              type="button"
              variant="primary"
              disabled={servicesOf(found).length === 0}
              onClick={() => add(found, false)}
            >
              Add account
            </Button>
          </>
        )}
    >
      {found === undefined
        ? (
          <FormLayout className="organizer__dialog-form">
            <TextField label="Your name" value={person} onChange={setPerson} />
            <EmailField
              label="Email address"
              description="The servers' settings are looked up by it."
              value={email}
              onChange={setEmail}
            />
            <PasswordField label="Password" defaultValue="password" />
          </FormLayout>
        )
        : (
          <Stack className="organizer__dialog-form">
            <Alert tone="success" heading="Settings found">
              {found.email.split('@')[1]} offers mail, calendars and contacts.
            </Alert>
            {(['mail', 'calendars', 'contacts'] as const).map((service) => (
              <Switch
                key={service}
                label={serviceLabels[service]}
                description={foundOf(found)[service]}
                checked={found[service].enabled}
                onChange={(enabled) => setFound(withService(found, service, enabled))}
              />
            ))}
          </Stack>
        )}
    </Dialog>
  );
}
