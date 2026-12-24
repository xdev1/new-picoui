import type { ListDetailItem } from 'picoui/react';

import type { Contact } from '../../domain/contacts.js';
import { Avatar } from '../../shared/avatar.js';

export { contactItem };

/** A contact as an entry of the list, below the first letter of the last name. */
const contactItem = ({ id, firstName, lastName, emails }: Contact): ListDetailItem => {
  const name = `${firstName} ${lastName}`;
  const email = emails[0]?.value ?? '';

  return {
    id,
    label: name,
    description: email,
    group: lastName.charAt(0).toUpperCase(),
    content: (
      <span className="organizer__person">
        <Avatar name={name} />
        <span className="organizer__person-text">
          <span className="organizer__ellipsis organizer__strong">{name}</span>
          <span className="organizer__ellipsis organizer__muted">{email}</span>
        </span>
      </span>
    ),
    menu: [{ label: 'Write' }, { label: 'Edit' }, { label: 'Delete', danger: true }],
  };
};
