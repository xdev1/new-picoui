import type { MenuEntry } from 'picoui/react';
import { Button, Heading, MenuButton, StatusView, Tooltip, useToasts } from 'picoui/react';

import { useMailSource } from '../../app/sources.js';
import type { Attachment, MailFolder, MailPerson, Message, MessageSummary } from '../../domain/mail.js';
import { Avatar } from '../../shared/avatar.js';
import { dateTimeText, sizeText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';
import { MessageBody } from './message-body.js';
import type { MessageActions } from './message-entry.js';
import { useMessage } from './use-mail.js';

export type { ComposeKind };
export { MessageView };

/** How a new message starts from one that is read. */
type ComposeKind = 'reply' | 'replyAll' | 'forward';

type MessageViewProps = {
  /** The message as its list has it; the rest is loaded. */
  summary: MessageSummary;
  /** The other folders of its account, to move it to. */
  folders: readonly MailFolder[];
  actions: MessageActions;
  onMove: (message: MessageSummary, to: MailFolder) => void;
  onCompose: (kind: ComposeKind, message: Message) => void;
};

const namesOf = (people: readonly MailPerson[]) => people.map(({ name }) => name).join(', ');

/** Hands a file to the browser, which saves it. */
function saveFile(content: Blob, name: string): void {
  const link = document.createElement('a');

  link.href = URL.createObjectURL(content);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

// A message to read: what can be done with it, its head, its text and its attachments.
function MessageView({ summary, folders, actions, onMove, onCompose }: MessageViewProps) {
  const mail = useMailSource();
  const toasts = useToasts();
  const { data: message, error, refetch } = useMessage(summary);
  const { subject, from, to, date, starred } = summary;

  const save = async (attachment: Attachment) => {
    if (message !== undefined) {
      try {
        saveFile(await mail.attachment(message, attachment), attachment.name);
      } catch (failure) {
        toasts.error(failure instanceof Error ? failure.message : String(failure));
      }
    }
  };

  const iconActions = [
    { label: 'Archive', icon: appIcons.archive, run: actions.archive },
    { label: 'Junk', icon: appIcons.junk, run: actions.junk },
    { label: 'Delete', icon: appIcons.trash, run: actions.remove },
  ];

  const moreActions: readonly MenuEntry[] = [
    { label: 'Mark as unread', onSelect: () => actions.markUnread(summary, true) },
    { label: starred ? 'Remove star' : 'Add star', onSelect: () => actions.star(summary, !starred) },
    ...(folders.length === 0 ? [] : [{
      label: 'Move to',
      submenu: folders.map((folder) => ({ label: folder.name, onSelect: () => onMove(summary, folder) })),
    }]),
  ];

  const compose = (kind: ComposeKind) => message !== undefined && onCompose(kind, message);

  return (
    <article className="organizer__message">
      <div className="organizer__toolbar">
        <Button type="button" disabled={message === undefined} onClick={() => compose('reply')}>
          {appIcons.reply} Reply
        </Button>
        <Button type="button" variant="subtle" disabled={message === undefined} onClick={() => compose('replyAll')}>
          {appIcons.replyAll} Reply all
        </Button>
        <Button type="button" variant="subtle" disabled={message === undefined} onClick={() => compose('forward')}>
          {appIcons.forward} Forward
        </Button>
        <span className="organizer__toolbar-end">
          {iconActions.map(({ label, icon, run }) =>
            run !== undefined && (
              <Tooltip key={label} text={label}>
                <Button type="button" variant="subtle" onClick={() => run(summary)}>{icon}</Button>
              </Tooltip>
            )
          )}
          <MenuButton
            variant="subtle"
            chevronless
            placement="bottom-end"
            aria-label="More actions"
            items={moreActions}
          >
            {appIcons.more}
          </MenuButton>
        </span>
      </div>
      <div className="organizer__scroll">
        <Heading level={3}>{subject === '' ? '(No subject)' : subject}</Heading>
        <header className="organizer__person">
          <Avatar name={from.name} />
          <span className="organizer__person-text">
            <span>
              <span className="organizer__strong">{from.name}</span>{' '}
              <span className="organizer__muted">{from.email}</span>
            </span>
            <span className="organizer__muted">To: {namesOf(to)}</span>
            {message !== undefined && message.cc.length > 0 && (
              <span className="organizer__muted">Cc: {namesOf(message.cc)}</span>
            )}
          </span>
          <span className="organizer__muted">{dateTimeText(date)}</span>
        </header>
        {error !== null && (
          <StatusView
            kind="error"
            heading="The message could not be loaded"
            message={error.message}
            actionLabel="Try again"
            onAction={() => void refetch()}
          />
        )}
        {message === undefined && error === null && <p className="organizer__muted">Loading…</p>}
        {message !== undefined && <MessageBody text={message.text} html={message.html} />}
        {message !== undefined && message.attachments.length > 0 && (
          <section className="organizer__section">
            <h3 className="organizer__caption">Attachments</h3>
            <ul className="organizer__attachments">
              {message.attachments.map((attachment) => (
                <li key={attachment.id} className="organizer__attachment">
                  {appIcons.attachment}
                  <span className="organizer__person-text">
                    <span className="organizer__strong">{attachment.name}</span>
                    <span className="organizer__muted">{sizeText(attachment.size)}</span>
                  </span>
                  <Tooltip text="Save">
                    <Button
                      type="button"
                      variant="subtle"
                      size="small"
                      aria-label={`Save ${attachment.name}`}
                      onClick={() => void save(attachment)}
                    >
                      {appIcons.download}
                    </Button>
                  </Tooltip>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
