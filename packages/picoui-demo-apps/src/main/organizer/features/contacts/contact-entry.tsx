import type { ListDetailItem } from 'picoui/react';
import { Avatar } from 'picoui/react';

import type { Contact } from '../../domain/contacts.js';
import { nameOf } from '../../domain/contacts.js';

export type { ContactActions };
export { contactItem };

/** What is done with a contact; one that is not possible is left out. */
type ContactActions = {
  /** A message to its first address. */
  write?: (contact: Contact) => void;
  /** An event with it. */
  meet?: (contact: Contact) => void;
  edit: (contact: Contact) => void;
  remove: (contact: Contact) => void;
};

/** A contact as an entry of the list, below the first letter of the last name. */
const contactItem = (contact: Contact, actions: ContactActions): ListDetailItem => {
  const name = nameOf(contact);
  const email = contact.emails[0]?.value ?? '';
  const { write } = actions;

  return {
    id: contact.id,
    label: name,
    description: email,
    group: (contact.lastName || name).charAt(0).toUpperCase(),
    content: (
      <span className="organizer__person">
        <Avatar name={name} aria-hidden />
        <span className="organizer__person-text">
          <span className="organizer__ellipsis organizer__strong">{name}</span>
          <span className="organizer__ellipsis organizer__muted">{email}</span>
        </span>
      </span>
    ),
    menu: [
      { label: 'Write', disabled: write === undefined || email === '', onSelect: () => write?.(contact) },
      { label: 'Edit', onSelect: () => actions.edit(contact) },
      { label: 'Delete', danger: true, onSelect: () => actions.remove(contact) },
    ],
  };
};
