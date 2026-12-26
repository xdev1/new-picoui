import type { Account, AccountSource } from '../domain/accounts.js';
import { discoveredAccount, accounts as sampleAccounts } from './account-data.js';

export { createSampleAccountSource };

/** The made-up accounts as a source: kept in the page's memory, and every provider and server answers. */
function createSampleAccountSource(): AccountSource {
  let accounts: readonly Account[] = sampleAccounts;

  return {
    services: ['mail', 'calendars', 'contacts'],

    accounts: async () => accounts.toSorted((one, other) => Number(other.isDefault) - Number(one.isDefault)),

    discover: async (person, email) => ({ account: discoveredAccount(person, email), found: true }),

    async save(account) {
      const others = accounts
        .filter(({ id }) => id !== account.id)
        .map((other) => (account.isDefault ? { ...other, isDefault: false } : other));
      const index = accounts.findIndex(({ id }) => id === account.id);

      accounts = index === -1 ? [...others, account] : others.toSpliced(index, 0, account);
    },

    async remove(account) {
      accounts = accounts.filter(({ id }) => id !== account.id);
    },

    async test({ mail }) {
      if (mail.incoming.host === '' || mail.outgoing.host === '') {
        throw new Error('Enter both servers first.');
      }
    },
  };
}
