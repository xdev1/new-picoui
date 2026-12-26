import { useState } from 'react';

import { Alert, Button, Dialog, EmailField, FormLayout, PasswordField, Stack, Switch, TextField } from 'picoui/react';

import { useAccountSource } from '../../app/sources.js';
import type { Account, AccountService } from '../../domain/accounts.js';
import { countText, newAccount, servicesOf, withService } from '../../domain/accounts.js';
import { serviceLabels } from './service-labels.js';
import { useAccountChange } from './use-accounts.js';

export { AddAccountDialog };

/** What was found of a service at the provider, below its switch. */
const foundOf = (account: Account): Record<AccountService, string> => ({
  mail: `IMAP ${account.mail.incoming.host} · SMTP ${account.mail.outgoing.host}`,
  calendars: `CalDAV · ${countText(account.calendars, 'calendar', 'calendars')}`,
  contacts: `CardDAV · ${countText(account.contacts, 'address book', 'address books')}`,
});

/** "mail, calendars and contacts". */
const listText = (words: readonly string[]) => new Intl.ListFormat('en-US', { type: 'conjunction' }).format(words);

type AddAccountDialogProps = {
  /** Whether it is the user's first account, which new messages are written with then. */
  first: boolean;
  onClose: () => void;
  /** The account was added; `manual`: its servers are still to enter or to correct. */
  onAdd: (account: Account, manual: boolean) => void;
};

// A new account in two steps: who the user is, then what the provider offers, each service to switch off. Mounted
// while it is open.
function AddAccountDialog({ first, onClose, onAdd }: AddAccountDialogProps) {
  const source = useAccountSource();
  const change = useAccountChange();
  const [person, setPerson] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // The account as its provider describes it, once it was looked up: the second step.
  const [found, setFound] = useState<Account>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const offered = found === undefined ? [] : servicesOf(found).filter((service) => source.services.includes(service));
  const valid = /^\S+@\S+\.\S+$/.test(email.trim());

  // Keeps the account, then signs in with it: one that cannot sign in is added too, its servers to correct.
  const add = async (added: Account, manual: boolean) => {
    const account = { ...added, isDefault: first };
    const passwords = { incoming: password, outgoing: password };

    setBusy(true);

    if (await change(() => source.save(account, passwords))) {
      const connected = manual
        || !account.mail.enabled
        || await change(() => source.test(account, {}), 'Account added');

      onClose();
      onAdd(account, manual || !connected);
    }

    setBusy(false);
  };

  const lookUp = async () => {
    setBusy(true);
    setError('');

    try {
      const answer = await source.discover(person.trim(), email.trim());

      if (answer.found) {
        setFound(answer.account);
      } else {
        setError(`Nothing is known of ${email.split('@')[1]}. Choose "Manual setup" and enter its servers.`);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    }

    setBusy(false);
  };

  return (
    <Dialog
      open
      heading="Add account"
      subheading={found === undefined ? 'Step 1 of 2: your address' : 'Step 2 of 2: what to use'}
      onToggle={(shown) => !shown && onClose()}
      footer={found === undefined
        ? (
          <>
            <Button
              type="button"
              variant="link"
              disabled={!valid || busy}
              onClick={() => void add(newAccount(person.trim(), email.trim()), true)}
            >
              Manual setup
            </Button>
            <Button type="button" onClick={onClose}>Cancel</Button>
            <Button type="button" variant="primary" disabled={!valid || busy} onClick={() => void lookUp()}>
              Continue
            </Button>
          </>
        )
        : (
          <>
            <Button type="button" disabled={busy} onClick={() => setFound(undefined)}>Back</Button>
            <Button
              type="button"
              variant="primary"
              disabled={offered.length === 0 || busy}
              onClick={() => void add(found, false)}
            >
              Add account
            </Button>
          </>
        )}
    >
      {found === undefined
        ? (
          <FormLayout className="organizer__dialog-form">
            <TextField label="Your name" autoComplete="name" value={person} onChange={setPerson} />
            <EmailField
              label="Email address"
              description="The servers' settings are looked up by it."
              autoComplete="email"
              value={email}
              onChange={setEmail}
            />
            <PasswordField
              label="Password"
              description="Some providers want a password made for apps."
              autoComplete="new-password"
              value={password}
              onChange={setPassword}
            />
            {error !== '' && <Alert tone="warning">{error}</Alert>}
          </FormLayout>
        )
        : (
          <Stack className="organizer__dialog-form">
            <Alert tone="success" heading="Settings found">
              {found.email.split('@')[1]} offers{' '}
              {listText(source.services.map((service) => serviceLabels[service].toLowerCase()))}.
            </Alert>
            {source.services.map((service) => (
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
