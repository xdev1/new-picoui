import { useState } from 'react';

import type { MenuEntry, NavTreeItem } from 'picoui/react';
import { Alert, Button, ListDetail, NavTree, StatusView, useDialogs } from 'picoui/react';

import { useContactSource } from '../../app/sources.js';
import type { AppEvent } from '../../domain/calendar.js';
import { newEvent } from '../../domain/calendar.js';
import type { AddressBook, Contact } from '../../domain/contacts.js';
import { contactsOf, nameOf, newContact } from '../../domain/contacts.js';
import type { MailDraft } from '../../domain/mail.js';
import { emptyDraft } from '../../domain/mail.js';
import { appIcons, iconImages } from '../../shared/icons.js';
import { ListHead } from '../../shared/list-head.js';
import { useStartSelection } from '../../shared/use-start-selection.js';
import { EventDialog } from '../calendar/event-dialog.js';
import { useCalendars } from '../calendar/use-calendar.js';
import { ComposeDialog } from '../mail/compose-dialog.js';
import { useMailAccounts } from '../mail/use-mail.js';
import { ContactDialog } from './contact-dialog.js';
import type { ContactActions } from './contact-entry.js';
import { contactItem } from './contact-entry.js';
import { ContactView } from './contact-view.js';
import { useAddressBooks, useContactChange, useContacts } from './use-contacts.js';

export { ContactsPage };

// The id of the entry of every book: the nav tree's for "none is chosen" is the empty one.
const ALL = 'all';

// One list each while nothing is loaded.
const noBooks: readonly AddressBook[] = [];
const noContacts: readonly Contact[] = [];

/** A dialog to open, for a contact. */
type ContactDialogKind =
  | { kind: 'contact'; contact: Contact; isNew: boolean }
  | { kind: 'message'; draft: MailDraft }
  | { kind: 'event'; event: AppEvent };

// The module "Address book": the books on the left, the contacts of the chosen one, the chosen contact beside them.
function ContactsPage() {
  const source = useContactSource();
  const dialogs = useDialogs();
  const change = useContactChange();
  const { data: books = noBooks, error: booksError } = useAddressBooks();
  const { data: contacts = noContacts, error: contactsError, isPending } = useContacts();
  // What a contact is written to with, and what an event with it is put in: the first of each.
  const { data: [mailAccount] = [] } = useMailAccounts();
  const { data: calendars = [] } = useCalendars();
  const [book, setBook] = useState(ALL);
  const [text, setText] = useState('');
  const [dialog, setDialog] = useState<ContactDialogKind & { key: number }>();
  const shown = contactsOf(contacts, book === ALL ? '' : book, text);
  const [selected, setSelected, listRef] = useStartSelection(isPending ? undefined : shown[0]?.id ?? '');
  // Also one that the search hides: it stays open.
  const contact = contacts.find(({ id }) => id === selected);
  const error = booksError ?? contactsError;
  const today = Temporal.Now.plainDateISO().toString();

  // The key makes each one a dialog of its own.
  const open = (opened: ContactDialogKind) => setDialog({ key: Date.now(), ...opened });

  const createBook = async () => {
    const answer = await dialogs.prompt({ title: 'New address book', label: 'Name', required: true });

    if (!answer.canceled) {
      const created = { id: crypto.randomUUID(), name: answer.value.trim() };

      if (await change(() => source.saveBook(created), 'Address book created')) {
        setBook(created.id);
        setSelected('');
      }
    }
  };

  const renameBook = async (renamed: AddressBook) => {
    const answer = await dialogs.prompt({
      title: 'Rename address book',
      label: 'Name',
      value: renamed.name,
      required: true,
    });

    if (!answer.canceled && answer.value.trim() !== renamed.name) {
      void change(() => source.saveBook({ ...renamed, name: answer.value.trim() }), 'Address book renamed');
    }
  };

  const removeBook = async (removed: AddressBook) => {
    const answer = await dialogs.confirm({
      critical: true,
      title: 'Delete address book',
      content: `Delete the address book "${removed.name}" with all its contacts? They cannot be restored.`,
      buttons: { confirm: 'Delete' },
    });

    if (!answer.canceled) {
      setBook(ALL);
      setSelected('');
      void change(() => source.removeBook(removed), 'Address book deleted');
    }
  };

  const actions: ContactActions = {
    ...(mailAccount === undefined ? {} : {
      write: (to) =>
        open({
          kind: 'message',
          draft: emptyDraft(mailAccount, [{ name: nameOf(to), email: to.emails[0]?.value ?? '' }]),
        }),
    }),
    ...(calendars[0] === undefined ? {} : {
      meet: (person) =>
        open({
          kind: 'event',
          event: { ...newEvent(calendars[0]!.id, today), title: `Meeting with ${nameOf(person)}` },
        }),
    }),
    edit: (edited) => open({ kind: 'contact', contact: edited, isNew: false }),

    async remove(removed) {
      const answer = await dialogs.confirm({
        critical: true,
        title: 'Delete contact',
        content: `Delete the contact "${nameOf(removed)}"?`,
        buttons: { confirm: 'Delete' },
      });

      if (!answer.canceled) {
        if (removed.id === selected) {
          setSelected('');
        }

        void change(() => source.remove(removed), 'Contact deleted');
      }
    },
  };

  const newBook: MenuEntry = { label: 'New address book', onSelect: () => void createBook() };

  const bookItems: readonly NavTreeItem[] = [
    {
      id: ALL,
      label: 'All address books',
      href: '#organizer/contacts',
      icon: iconImages.contacts,
      badge: { text: String(contacts.length) },
      menu: [newBook],
    },
    ...books.map((each): NavTreeItem => ({
      id: each.id,
      label: each.name,
      href: '#organizer/contacts',
      icon: iconImages.folder,
      badge: { text: String(contacts.filter((one) => one.book === each.id).length) },
      menu: [
        { items: [newBook] },
        {
          items: [
            { label: 'Rename', onSelect: () => void renameBook(each) },
            { label: 'Delete', danger: true, onSelect: () => void removeBook(each) },
          ],
        },
      ],
    })),
  ];

  const title = bookItems.find(({ id }) => id === book)?.label ?? '';
  // A new contact's book: the chosen one, else the first.
  const bookOfNew = book === ALL ? books[0]?.id : book;

  return (
    <div className="organizer__body" data-panes="list">
      <aside className="organizer__side" aria-label="Address books">
        <Button
          type="button"
          variant="primary"
          disabled={bookOfNew === undefined}
          onClick={() =>
            bookOfNew !== undefined && open({ kind: 'contact', contact: newContact(bookOfNew), isNew: true })}
        >
          {appIcons.plus}
          New contact
        </Button>
        {error !== null && <Alert tone="danger">{error.message}</Alert>}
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
        items={shown.map((each) => contactItem(each, actions))}
        selected={selected}
        onSelect={setSelected}
        topContent={
          <ListHead
            title={title}
            count={isPending ? 'Loading…' : `${shown.length} ${shown.length === 1 ? 'contact' : 'contacts'}`}
            searchLabel="Search contacts"
            text={text}
            onTextChange={setText}
          />
        }
        emptyContent={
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
            book={books.find(({ id }) => id === contact.book)?.name ?? ''}
            actions={actions}
          />
        )}
      </ListDetail>
      {dialog?.kind === 'contact' && (
        <ContactDialog
          key={dialog.key}
          contact={dialog.contact}
          isNew={dialog.isNew}
          books={books}
          onClose={(saved) => {
            setDialog(undefined);

            if (saved !== undefined) {
              setSelected(saved.id);
            }
          }}
        />
      )}
      {dialog?.kind === 'message' && mailAccount !== undefined && (
        <ComposeDialog
          key={dialog.key}
          draft={dialog.draft}
          accounts={[mailAccount]}
          onClose={() => setDialog(undefined)}
        />
      )}
      {dialog?.kind === 'event' && (
        <EventDialog
          key={dialog.key}
          event={dialog.event}
          isNew
          calendars={calendars}
          onClose={() => setDialog(undefined)}
        />
      )}
    </div>
  );
}
