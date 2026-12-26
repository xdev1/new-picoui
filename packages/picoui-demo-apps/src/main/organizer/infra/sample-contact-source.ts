import type { AddressBook, Contact, ContactSource } from '../domain/contacts.js';
import { addressBooks, contacts as sampleContacts } from './contact-data.js';
import { withEntry } from './with-entry.js';

export { createSampleContactSource };

/** The made-up address books as a source: kept in the page's memory. */
function createSampleContactSource(): ContactSource {
  let books: readonly AddressBook[] = addressBooks;
  let contacts: readonly Contact[] = sampleContacts;

  return {
    books: async () => books,
    contacts: async () => contacts,

    async saveBook(book) {
      books = withEntry(books, book);
    },

    async removeBook(book) {
      books = books.filter(({ id }) => id !== book.id);
      contacts = contacts.filter((contact) => contact.book !== book.id);
    },

    async save(contact) {
      contacts = withEntry(contacts, contact);
    },

    async remove(contact) {
      contacts = contacts.filter(({ id }) => id !== contact.id);
    },
  };
}
