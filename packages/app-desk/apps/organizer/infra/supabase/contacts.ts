import type {
  AddressBook,
  Contact,
  ContactSource,
  LabeledValue,
} from '../../../../../picoui-demo-apps/src/main/organizer/domain/contacts.js';
import type { Place } from './place.js';
import { rowsOf } from './rows.js';

export { contactSourceOf };

/** A row of `organizer_contacts`. */
type ContactRow = {
  id: string;
  book_id: string;
  first_name: string;
  last_name: string;
  company: string | null;
  role: string | null;
  emails: LabeledValue[];
  phones: LabeledValue[];
  address: string[] | null;
  birthday: string | null;
  note: string | null;
};

const CONTACT_COLUMNS = 'id, book_id, first_name, last_name, company, role, emails, phones, address, birthday, note';

// The book a user has from the start.
const FIRST_BOOK = 'Personal';

const contactOf = (row: ContactRow): Contact => ({
  id: row.id,
  book: row.book_id,
  firstName: row.first_name,
  lastName: row.last_name,
  emails: row.emails,
  phones: row.phones,
  ...(row.company === null ? {} : { company: row.company }),
  ...(row.role === null ? {} : { role: row.role }),
  ...(row.address === null ? {} : { address: row.address }),
  ...(row.birthday === null ? {} : { birthday: row.birthday }),
  ...(row.note === null ? {} : { note: row.note }),
});

/** The user's address books and contacts in the tenant: rows of `organizer_address_books` and `organizer_contacts`. */
function contactSourceOf(place: Place): ContactSource {
  const { client, tenantId } = place;

  const loadBooks = async () =>
    rowsOf<AddressBook>(
      await client.from('organizer_address_books').select('id, name').eq('tenant_id', tenantId).order('created_at'),
    );

  return {
    // A user is never without a book: the first one is made when there is none.
    async books() {
      const books = await loadBooks();

      if (books.length > 0) {
        return books;
      }

      // Asked twice at once (the app and a card of the start page), it is still made once.
      rowsOf(
        await client
          .from('organizer_address_books')
          .upsert({ tenant_id: tenantId, name: FIRST_BOOK }, {
            onConflict: 'tenant_id,user_id,name',
            ignoreDuplicates: true,
          }),
      );

      return loadBooks();
    },

    contacts: async () =>
      rowsOf<ContactRow>(
        await client.from('organizer_contacts').select(CONTACT_COLUMNS).eq('tenant_id', tenantId),
      ).map(contactOf),

    async saveBook({ id, name }) {
      rowsOf(await client.from('organizer_address_books').upsert({ id, tenant_id: tenantId, name }));
    },

    async removeBook({ id }) {
      rowsOf(await client.from('organizer_address_books').delete().eq('id', id));
    },

    async save(contact) {
      rowsOf(
        await client.from('organizer_contacts').upsert({
          id: contact.id,
          tenant_id: tenantId,
          book_id: contact.book,
          first_name: contact.firstName,
          last_name: contact.lastName,
          company: contact.company ?? null,
          role: contact.role ?? null,
          emails: contact.emails,
          phones: contact.phones,
          address: contact.address ?? null,
          birthday: contact.birthday ?? null,
          note: contact.note ?? null,
        }),
      );
    },

    async remove({ id }) {
      rowsOf(await client.from('organizer_contacts').delete().eq('id', id));
    },
  };
}
