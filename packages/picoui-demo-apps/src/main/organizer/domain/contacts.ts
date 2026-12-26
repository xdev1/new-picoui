export type { AddressBook, Contact, ContactSource, LabeledValue };
export { contactsOf, nameOf, newContact };

type AddressBook = {
  id: string;
  name: string;
};

type Contact = {
  id: string;
  book: string;
  firstName: string;
  lastName: string;
  company?: string;
  role?: string;
  emails: readonly LabeledValue[];
  phones: readonly LabeledValue[];
  /** The lines of the address. */
  address?: readonly string[];
  /** A day (`1988-03-14`). */
  birthday?: string;
  note?: string;
};

/** One of several of a kind, e.g. a phone number, with what it is for ("Work"). */
type LabeledValue = {
  label: string;
  value: string;
};

/**
 * Where the address books and their contacts are kept. The app's host gives it; a function that fails rejects with
 * an `Error` whose message is for the user.
 */
type ContactSource = {
  /** The user's address books, in the order they were made; never none. */
  books(): Promise<readonly AddressBook[]>;
  /** The contacts of all books. */
  contacts(): Promise<readonly Contact[]>;
  /** Keeps a new or a renamed book. */
  saveBook(book: AddressBook): Promise<void>;
  /** Removes a book with its contacts. */
  removeBook(book: AddressBook): Promise<void>;
  /** Keeps a new or a changed contact. */
  save(contact: Contact): Promise<void>;
  remove(contact: Contact): Promise<void>;
};

/** A contact's name as it is shown; one without a name is shown by its company or its first address. */
const nameOf = ({ firstName, lastName, company, emails }: Contact) =>
  `${firstName} ${lastName}`.trim() || company || emails[0]?.value || 'No name';

/** A new contact of a book, not saved yet. */
const newContact = (book: string): Contact => ({
  id: crypto.randomUUID(),
  book,
  firstName: '',
  lastName: '',
  emails: [],
  phones: [],
});

/** The contacts of a book (`''`: of every one) that have the text in them, by their last names. */
function contactsOf(contacts: readonly Contact[], book: string, text: string): readonly Contact[] {
  const searched = text.trim().toLowerCase();

  return contacts
    .filter((contact) => book === '' || contact.book === book)
    .filter(({ firstName, lastName, company = '', emails }) =>
      [`${firstName} ${lastName}`, company, ...emails.map(({ value }) => value)]
        .join('\n').toLowerCase().includes(searched)
    )
    .toSorted((one, other) =>
      one.lastName.localeCompare(other.lastName) || one.firstName.localeCompare(other.firstName)
    );
}
