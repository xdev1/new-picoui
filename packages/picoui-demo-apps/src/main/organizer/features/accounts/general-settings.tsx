import { Button, Checkbox, EmailField, FormActions, FormLayout, TextareaField, TextField } from 'picoui/react';

import type { Account } from '../../domain/accounts.js';

export { GeneralSettings };

type GeneralSettingsProps = {
  account: Account;
  /** Whether new messages are written with this account. */
  isDefault: boolean;
  onSave: () => void;
};

// Who the user is with this account: its name in the app, the sender and the signature.
function GeneralSettings({ account, isDefault, onSave }: GeneralSettingsProps) {
  return (
    <FormLayout className="organizer__form" labels="aside">
      <TextField
        label="Account name"
        description="How the account is called in this app."
        defaultValue={account.name}
        required
      />
      <TextField label="Your name" description="What the recipients see." defaultValue={account.person} />
      <EmailField label="Email address" defaultValue={account.email} required />
      <TextareaField label="Signature" rows={3} defaultValue={account.signature} />
      <Checkbox label="Use this account for new messages" defaultChecked={isDefault} />
      <FormActions>
        <Button type="button" variant="primary" onClick={onSave}>Save</Button>
      </FormActions>
    </FormLayout>
  );
}
