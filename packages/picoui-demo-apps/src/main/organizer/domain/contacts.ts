export type { AddressBook, Contact };
export { contactsOf };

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
