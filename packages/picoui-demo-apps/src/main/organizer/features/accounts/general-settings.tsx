import { useState } from 'react';

import { Button, Checkbox, EmailField, FormActions, FormLayout, TextareaField, TextField } from 'picoui/react';

import type { Account } from '../../domain/accounts.js';

export { GeneralSettings };

type GeneralSettingsProps = {
  account: Account;
  /** The user saves what the form has. */
  onSave: (account: Account) => void;
};

// Who the user is with this account: its name in the app, the sender and the signature.
function GeneralSettings({ account, onSave }: GeneralSettingsProps) {
  const [name, setName] = useState(account.name);
  const [person, setPerson] = useState(account.person);
  const [email, setEmail] = useState(account.email);
  const [signature, setSignature] = useState(account.signature);
  const [isDefault, setDefault] = useState(account.isDefault);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ ...account, name: name.trim(), person: person.trim(), email, signature, isDefault });
      }}
    >
      <FormLayout className="organizer__form" labels="aside">
        <TextField
          label="Account name"
          description="How the account is called in this app."
          required
          value={name}
          onChange={setName}
        />
        <TextField label="Your name" description="What the recipients see." value={person} onChange={setPerson} />
        <EmailField label="Email address" required value={email} onChange={setEmail} />
        <TextareaField label="Signature" rows={3} value={signature} onChange={setSignature} />
        <Checkbox
          label="Use this account for new messages"
          // One account is the default: it stops being it when another one becomes it.
          disabled={account.isDefault}
          checked={isDefault}
          onChange={setDefault}
        />
        <FormActions>
          <Button variant="primary">Save</Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
