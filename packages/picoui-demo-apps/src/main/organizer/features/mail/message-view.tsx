import type { MenuEntry } from 'picoui/react';
import { Button, Heading, MenuButton, Tooltip } from 'picoui/react';

import type { MailPerson, Message } from '../../domain/mail.js';
import { Avatar } from '../../shared/avatar.js';
import { dateTimeText, sizeText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';

export { MessageView };

type MessageViewProps = {
  message: Message;
};

const moreActions: readonly MenuEntry[] = [
  {
    items: [
      { label: 'Mark as unread' },
      { label: 'Add star' },
      { label: 'Move to…' },
    ],
  },
  { items: [{ label: 'Print…' }, { label: 'Show source' }] },
];

const iconActions = [
  { label: 'Archive', icon: appIcons.archive },
  { label: 'Junk', icon: appIcons.junk },
  { label: 'Delete', icon: appIcons.trash },
] as const;

const namesOf = (people: readonly MailPerson[]) => people.map(({ name }) => name).join(', ');

// A message to read: what can be done with it, its head, its text and its attachments.
function MessageView({ message }: MessageViewProps) {
  const { subject, from, to, date, body, attachments = [] } = message;

  return (
    <article className="organizer__message">
      <div className="organizer__toolbar">
        <Button type="button">{appIcons.reply} Reply</Button>
        <Button type="button" variant="subtle">{appIcons.replyAll} Reply all</Button>
        <Button type="button" variant="subtle">{appIcons.forward} Forward</Button>
        <span className="organizer__toolbar-end">
          {iconActions.map(({ label, icon }) => (
            <Tooltip key={label} text={label}>
              <Button type="button" variant="subtle">{icon}</Button>
            </Tooltip>
          ))}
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
        <Heading level={3}>{subject}</Heading>
        <header className="organizer__person">
          <Avatar name={from.name} />
          <span className="organizer__person-text">
            <span>
              <span className="organizer__strong">{from.name}</span>{' '}
              <span className="organizer__muted">{from.email}</span>
            </span>
            <span className="organizer__muted">To: {namesOf(to)}</span>
          </span>
          <span className="organizer__muted">{dateTimeText(date)}</span>
        </header>
        <div className="organizer__text">
          {body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
        {attachments.length > 0 && (
          <section className="organizer__section">
            <h3 className="organizer__caption">Attachments</h3>
            <ul className="organizer__attachments">
              {attachments.map(({ name, size }) => (
                <li key={name} className="organizer__attachment">
                  {appIcons.attachment}
                  <span className="organizer__person-text">
                    <span className="organizer__strong">{name}</span>
                    <span className="organizer__muted">{sizeText(size)}</span>
                  </span>
                  <Tooltip text="Save">
                    <Button type="button" variant="subtle" size="small" aria-label={`Save ${name}`}>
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
