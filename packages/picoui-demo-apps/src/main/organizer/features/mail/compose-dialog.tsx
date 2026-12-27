import type { RichTextTool } from 'pico-tiptap';
import { RichTextEditor } from 'pico-tiptap/react';
import { useState } from 'react';

import type { FileItem } from 'picoui/react';
import { Alert, Button, Dialog, FileUpload, FormLayout, SelectField, TextField, useDialogs } from 'picoui/react';

import { useMailSource } from '../../app/sources.js';
import type { MailAccount, MailDraft } from '../../domain/mail.js';
import { peopleOf, peopleText } from '../../domain/mail.js';
import { plainTextOf } from './plain-text.js';
import { useMailChange } from './use-mail.js';

export { ComposeDialog };

// The most a file to attach may have: the message goes to the gateway in one request.
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

// What a message is formatted with. No pictures: one in a mail is a file sent along, not an address.
const messageTools: readonly RichTextTool[] = [
  'bold',
  'italic',
  'underline',
  '|',
  'bulletList',
  'orderedList',
  'blockquote',
  '|',
  'link',
  '|',
  'undo',
  'redo',
];

// An attached file is kept in the page until the message is sent: nothing is uploaded before.
const keepFile = () => Promise.resolve();

type ComposeDialogProps = {
  /** What the message starts with. */
  draft: MailDraft;
  accounts: readonly MailAccount[];
  /** The dialog is done: the message was sent, or given up. */
  onClose: () => void;
};

const recipientsError = 'Enter email addresses, separated by commas.';

// A message to write and send. Mounted for one message: its state starts with the draft.
function ComposeDialog({ draft, accounts, onClose }: ComposeDialogProps) {
  const mail = useMailSource();
  const dialogs = useDialogs();
  const change = useMailChange();
  const [account, setAccount] = useState(draft.account);
  const [to, setTo] = useState(peopleText(draft.to));
  const [cc, setCc] = useState(peopleText(draft.cc));
  const [bcc, setBcc] = useState(peopleText(draft.bcc));
  const [subject, setSubject] = useState(draft.subject);
  const [html, setHtml] = useState(draft.html);
  const [files, setFiles] = useState<readonly FileItem[]>([]);
  const [changed, setChanged] = useState(false);
  // After the first try to send, the fields say what is wrong with them.
  const [checked, setChecked] = useState(false);
  const [sending, setSending] = useState(false);

  const recipients = { to: peopleOf(to), cc: peopleOf(cc), bcc: peopleOf(bcc) };
  const count = (recipients.to?.length ?? 0) + (recipients.cc?.length ?? 0) + (recipients.bcc?.length ?? 0);
  const attached = files.filter(({ status }) => status === 'done').map(({ file }) => file);

  const edit = <Value,>(set: (value: Value) => void) => (value: Value) => {
    set(value);
    setChanged(true);
  };

  const errorOf = (people: unknown, first = false) =>
    !checked ? '' : people === null ? recipientsError : first && count === 0 ? 'Enter a recipient.' : '';

  const send = async () => {
    setChecked(true);

    if (recipients.to === null || recipients.cc === null || recipients.bcc === null || count === 0 || sending) {
      return;
    }

    if (subject.trim() === '') {
      const answer = await dialogs.confirm({ content: 'Send this message without a subject?' });

      if (answer.canceled) {
        return;
      }
    }

    setSending(true);

    const sent = await change(
      () =>
        mail.send({
          ...draft,
          account,
          to: recipients.to ?? [],
          cc: recipients.cc ?? [],
          bcc: recipients.bcc ?? [],
          subject: subject.trim(),
          html,
          text: plainTextOf(html),
          attachments: attached,
        }),
      'Message sent',
    );

    setSending(false);

    if (sent) {
      onClose();
    }
  };

  // What was written is not dropped without a question.
  const giveUp = async () => {
    if (changed) {
      const answer = await dialogs.confirm({
        critical: true,
        title: 'Discard message',
        content: 'Discard this message? What you wrote is lost.',
        buttons: { confirm: 'Discard' },
      });

      if (answer.canceled) {
        return;
      }
    }

    onClose();
  };

  return (
    <Dialog
      open
      heading={draft.replyTo !== undefined ? 'Reply' : draft.forwardOf !== undefined ? 'Forward' : 'New message'}
      width="wide"
      onCancel={(event) => {
        event.preventDefault();
        void giveUp();
      }}
      footer={
        <>
          <Button type="button" onClick={() => void giveUp()}>Cancel</Button>
          <Button type="button" variant="primary" aria-disabled={sending} onClick={() => void send()}>
            {sending ? 'Sending…' : 'Send'}
          </Button>
        </>
      }
    >
      <FormLayout className="organizer__compose" labels="aside">
        {accounts.length > 1 && (
          <SelectField
            className="organizer__choice"
            label="From"
            options={accounts.map(({ id, name, email }) => ({ value: id, label: `${name} <${email}>` }))}
            required
            value={account}
            onChange={([chosen = account]) => edit(setAccount)(chosen)}
          />
        )}
        <TextField
          label="To"
          autoFocus={draft.to.length === 0}
          value={to}
          error={errorOf(recipients.to, true)}
          onChange={edit(setTo)}
        />
        <TextField label="Cc" value={cc} error={errorOf(recipients.cc)} onChange={edit(setCc)} />
        <TextField label="Bcc" value={bcc} error={errorOf(recipients.bcc)} onChange={edit(setBcc)} />
        <TextField label="Subject" value={subject} onChange={edit(setSubject)} />
        <RichTextEditor
          label="Message"
          rows={12}
          maxRows={24}
          toolbar={messageTools}
          autoFocus={draft.to.length > 0}
          value={html}
          onChange={edit(setHtml)}
        />
        <FileUpload
          label="Attachments"
          multiple
          density="compact"
          maxFileSize={MAX_ATTACHMENT_SIZE}
          upload={keepFile}
          onChange={(items) => {
            setFiles(items);
            setChanged(true);
          }}
        />
        {draft.forwardOf?.hasAttachments === true && (
          <Alert tone="info">The attachments of the forwarded message are sent along.</Alert>
        )}
      </FormLayout>
    </Dialog>
  );
}
