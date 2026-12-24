import { Badge, Button, Card, DescriptionList, DescriptionListItem, Grid, Heading, Link } from 'picoui/react';

import type { Contact } from '../../domain/contacts.js';
import { Avatar } from '../../shared/avatar.js';
import { longDayText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';

export { ContactView };

type ContactViewProps = {
  contact: Contact;
  /** The name of its address book. */
  book: string;
};

// A contact: who it is, what can be done with it, and its details in a card each.
function ContactView({ contact, book }: ContactViewProps) {
  const { firstName, lastName, role, company, emails, phones, address, birthday, note } = contact;
  const name = `${firstName} ${lastName}`;

  return (
    <article className="organizer__scroll">
      <header className="organizer__contact">
        <Avatar name={name} size="large" />
        <span className="organizer__person-text">
          <Heading level={2}>{name}</Heading>
          <span className="organizer__muted">{[role, company].filter((text) => text !== undefined).join(' · ')}</span>
          <span>
            <Badge>{book}</Badge>
          </span>
        </span>
      </header>
      <div className="organizer__toolbar">
        <Button type="button">{appIcons.mail} Write</Button>
        <Button type="button" variant="subtle">{appIcons.calendar} New event</Button>
        <span className="organizer__toolbar-end">
          <Button type="button" variant="subtle">{appIcons.pencil} Edit</Button>
          <Button type="button" variant="subtle" danger>{appIcons.trash} Delete</Button>
        </span>
      </div>
      <Grid minColumnWidth="18rem">
        <Card heading="Contact">
          <DescriptionList>
            {emails.map(({ label, value }) => (
              <DescriptionListItem key={value} label={`Email (${label.toLowerCase()})`}>
                <Link href={`mailto:${value}`}>{value}</Link>
              </DescriptionListItem>
            ))}
            {phones.map(({ label, value }) => (
              <DescriptionListItem key={value} label={`Phone (${label.toLowerCase()})`}>
                <Link href={`tel:${value.replaceAll(' ', '')}`}>{value}</Link>
              </DescriptionListItem>
            ))}
          </DescriptionList>
        </Card>
        {address !== undefined && (
          <Card heading="Address">
            <address className="organizer__address">{address.join('\n')}</address>
          </Card>
        )}
        {(birthday !== undefined || note !== undefined) && (
          <Card heading="Personal">
            <DescriptionList>
              {birthday !== undefined && (
                <DescriptionListItem label="Birthday">{longDayText(birthday)}</DescriptionListItem>
              )}
              {note !== undefined && <DescriptionListItem label="Note">{note}</DescriptionListItem>}
            </DescriptionList>
          </Card>
        )}
      </Grid>
    </article>
  );
}
