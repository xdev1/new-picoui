import { useState } from 'react';

import {
  Button,
  FormActions,
  FormLayout,
  FormSection,
  PasswordField,
  SelectField,
  Switch,
  TextField,
} from 'picoui/react';

import type { AccountPasswords, MailSecurity, MailServer, MailService } from '../../domain/accounts.js';

export { MailSettings };

const securities: readonly { value: MailSecurity; label: string }[] = [
  { value: 'tls', label: 'SSL/TLS' },
  { value: 'starttls', label: 'STARTTLS' },
  { value: 'none', label: 'None' },
];

/** A port as typed: its digits, if they are a port. A text field: a number field would group it. */
function portOf(text: string): number | null {
  const port = Number(text.replace(/\D/g, ''));

  return port >= 1 && port <= 65535 ? port : null;
}

type ServerFieldsProps = {
  server: MailServer;
  password: string;
  /** Whether the server is a saved one, which has a password already. */
  known: boolean;
  disabled: boolean;
  onChange: (server: MailServer) => void;
  onPasswordChange: (password: string) => void;
};

// The fields of one server. A saved password is never shown: an empty field keeps it.
function ServerFields({ server, password, known, disabled, onChange, onPasswordChange }: ServerFieldsProps) {
  return (
    <>
      <TextField
        label="Server"
        placeholder="mail.example.com"
        disabled={disabled}
        value={server.host}
        onChange={(host) => onChange({ ...server, host: host.trim() })}
      />
      <TextField
        label="Port"
        description="Empty: the usual one of the security."
        inputMode="numeric"
        maxLength={5}
        disabled={disabled}
        value={server.port === null ? '' : String(server.port)}
        onChange={(text) => onChange({ ...server, port: portOf(text) })}
      />
      <SelectField
        className="organizer__choice"
        label="Security"
        options={securities}
        required
        disabled={disabled}
        value={server.security}
        onChange={([security = server.security]) => onChange({ ...server, security: security as MailSecurity })}
      />
      <TextField
        label="User name"
        disabled={disabled}
        value={server.user}
        onChange={(user) => onChange({ ...server, user })}
      />
      <PasswordField
        label="Password"
        placeholder={known ? 'Unchanged' : ''}
        autoComplete="new-password"
        disabled={disabled}
        value={password}
        onChange={onPasswordChange}
      />
    </>
  );
}

type MailSettingsProps = {
  mail: MailService;
  /** Signs in to the servers as the form has them. */
  onTest: (mail: MailService, passwords: AccountPasswords) => void;
  /** The user saves what the form has. */
  onSave: (mail: MailService, passwords: AccountPasswords) => void;
};

// An account's mail: the server its messages come from, and the one that sends them.
function MailSettings({ mail, onTest, onSave }: MailSettingsProps) {
  const [draft, setDraft] = useState(mail);
  const [incoming, setIncoming] = useState('');
  const [outgoing, setOutgoing] = useState('');
  const disabled = !draft.enabled;

  // A password that was not entered stays as it is.
  const passwords: AccountPasswords = {
    ...(incoming === '' ? {} : { incoming }),
    ...(outgoing === '' ? {} : { outgoing }),
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft, passwords);
      }}
    >
      <FormLayout className="organizer__form" labels="aside">
        <Switch
          label="Use this account for mail"
          checked={draft.enabled}
          onChange={(enabled) => setDraft({ ...draft, enabled })}
        />
        <FormSection heading="Incoming mail (IMAP)">
          <ServerFields
            server={draft.incoming}
            password={incoming}
            known={mail.incoming.host !== ''}
            disabled={disabled}
            onChange={(server) => setDraft({ ...draft, incoming: server })}
            onPasswordChange={setIncoming}
          />
        </FormSection>
        <FormSection heading="Outgoing mail (SMTP)">
          <ServerFields
            server={draft.outgoing}
            password={outgoing}
            known={mail.outgoing.host !== ''}
            disabled={disabled}
            onChange={(server) => setDraft({ ...draft, outgoing: server })}
            onPasswordChange={setOutgoing}
          />
        </FormSection>
        <FormActions>
          <Button variant="primary">Save</Button>
          <Button type="button" disabled={disabled} onClick={() => onTest(draft, passwords)}>Test connection</Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
