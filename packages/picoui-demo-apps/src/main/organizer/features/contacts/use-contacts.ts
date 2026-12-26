import { useQuery } from '@tanstack/react-query';

import { useContactSource } from '../../app/sources.js';
import { useChange } from '../../shared/use-change.js';

export { useAddressBooks, useContactChange, useContacts };

/** The keys of what is cached of the address books. */
const contactKeys = {
  all: ['contacts'],
  books: ['contacts', 'books'],
  contacts: ['contacts', 'contacts'],
} as const;

function useAddressBooks() {
  const source = useContactSource();

  return useQuery({ queryKey: contactKeys.books, queryFn: () => source.books() });
}

/** The contacts of all books: a user has few, so the page chooses and searches among them itself. */
function useContacts() {
  const source = useContactSource();

  return useQuery({ queryKey: contactKeys.contacts, queryFn: () => source.contacts() });
}

/** Runs a change of the books or the contacts, which are asked again then. */
const useContactChange = () => useChange(contactKeys.all);
