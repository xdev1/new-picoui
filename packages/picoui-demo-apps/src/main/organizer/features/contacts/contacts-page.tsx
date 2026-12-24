import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { Button, ListDetail, NavTree, StatusView } from 'picoui/react';

import { contactsOf } from '../../domain/contacts.js';
import { addressBooks, contacts } from '../../infra/contact-data.js';
import { appIcons, iconImages } from '../../shared/icons.js';
import { ListHead } from '../../shared/list-head.js';
import { useStartSelection } from '../../shared/use-start-selection.js';
import { contactItem } from './contact-entry.js';
import { ContactView } from './contact-view.js';

export { ContactsPage };

// The id of the entry of every book: the nav tree's for "none is chosen" is the empty one.
const ALL = 'all';

const bookItem = (id: string, label: string, icon: string, count: number): NavTreeItem => ({
  id,
  label,
  href: '#organizer/contacts',
  icon,
  badge: { text: String(count) },
});

const bookItems: readonly NavTreeItem[] = [
  bookItem(ALL, 'All address books', iconImages.contacts, contacts.length),
  ...addressBooks.map(({ id, name }) =>
    bookItem(id, name, iconImages.folder, contacts.filter(({ book }) => book === id).length)
  ),
];

// The module "Address book": the books on the left, the contacts of the chosen one, the chosen contact beside them.
function ContactsPage() {
  const [book, setBook] = useState(ALL);
  const [text, setText] = useState('');
  const [selected, setSelected, listRef] = useStartSelection('anna-berger');
  const shown = contactsOf(contacts, book === ALL ? '' : book, text);
  const title = bookItems.find(({ id }) => id === book)?.label ?? '';
  // Also one that the search hides: it stays open.
  const contact = contacts.find(({ id }) => id === selected);

  return (
    <div className="organizer__body" data-panes="list">
      <aside className="organizer__side" aria-label="Address books">
        <Button type="button" variant="primary">
          {appIcons.plus}
          New contact
        </Button>
        <nav className="organizer__tree" aria-label="Address books">
          <NavTree
            items={bookItems}
            active={book}
            density="compact"
            onNavigate={(id) => {
              setBook(id);
              setSelected('');
            }}
          />
        </nav>
      </aside>
      <ListDetail
        ref={listRef}
        className="organizer__list-detail"
        label={title}
        listWidth="21em"
        items={shown.map(contactItem)}
        selected={selected}
        onSelect={setSelected}
        top={
          <ListHead
            title={title}
            count={`${shown.length} ${shown.length === 1 ? 'contact' : 'contacts'}`}
            searchLabel="Search contacts"
            text={text}
            onTextChange={setText}
          />
        }
        empty={
          <StatusView
            kind="empty"
            heading="No contact selected"
            message="Choose a contact in the list to see it here."
          />
        }
      >
        {contact !== undefined && (
          <ContactView
            contact={contact}
            book={addressBooks.find(({ id }) => id === contact.book)?.name ?? ''}
          />
        )}
      </ListDetail>
    </div>
  );
}
