import {
  Button,
  FormActions,
  FormLayout,
  FormSection,
  NumberField,
  PasswordField,
  Switch,
  TextField,
} from 'picoui/react';

import type { MailServer, MailService } from '../../domain/accounts.js';
import { Choice } from './choice.js';

export { MailSettings };

const securities = [
  { value: 'tls', label: 'SSL/TLS' },
  { value: 'starttls', label: 'STARTTLS' },
  { value: 'none', label: 'None' },
] as const;

const authentications = [
  { value: 'password', label: 'Password' },
  { value: 'oauth', label: 'OAuth 2.0', description: 'Sign in at the provider.' },
] as const;

type ServerFieldsProps = {
  server: MailServer;
  disabled: boolean;
};

// The fields of one server; a known server has a password, which is never shown.
function ServerFields({ server, disabled }: ServerFieldsProps) {
  return (
    <>
      <TextField label="Server" placeholder="mail.example.com" defaultValue={server.host} disabled={disabled} />
      <NumberField label="Port" defaultValue={server.port} disabled={disabled} />
      <Choice label="Security" options={securities} start={server.security} disabled={disabled} />
      <Choice label="Authentication" options={authentications} start="password" disabled={disabled} />
      <TextField label="User name" defaultValue={server.user} disabled={disabled} />
      <PasswordField label="Password" defaultValue={server.host === '' ? '' : 'password'} disabled={disabled} />
    </>
  );
}

type MailSettingsProps = {
  mail: MailService;
  onToggle: (enabled: boolean) => void;
  onTest: () => void;
  onSave: () => void;
};

// An account's mail: the server its messages come from, and the one that sends them.
function MailSettings({ mail, onToggle, onTest, onSave }: MailSettingsProps) {
  const disabled = !mail.enabled;

  return (
    <FormLayout className="organizer__form" labels="aside">
      <Switch label="Use this account for mail" checked={mail.enabled} onChange={onToggle} />
      <FormSection heading="Incoming mail (IMAP)">
        <ServerFields server={mail.incoming} disabled={disabled} />
      </FormSection>
      <FormSection heading="Outgoing mail (SMTP)">
        <ServerFields server={mail.outgoing} disabled={disabled} />
      </FormSection>
      <FormActions>
        <Button type="button" variant="primary" onClick={onSave}>Save</Button>
        <Button type="button" disabled={disabled} onClick={onTest}>Test connection</Button>
      </FormActions>
    </FormLayout>
  );
}
