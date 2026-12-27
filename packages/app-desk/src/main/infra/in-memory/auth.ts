import type { AuthPort, Session } from '../../ports.js';
import type { Store } from './store.js';
import { later, newId, signedIn } from './store.js';

export { authOf };

/** The accounts in memory. Whoever the store starts with is signed in: a demo asks for no password. */
function authOf(store: Store): AuthPort {
  const listeners = new Set<(session: Session | null) => void>();

  const session = (): Session | null => {
    const account = store.accounts.find(({ id }) => id === store.userId);

    return account ? { user: { id: account.id, email: account.email } } : null;
  };

  const signInAs = (userId: string | null) => {
    store.userId = userId;

    for (const listener of listeners) {
      listener(session());
    }
  };

  const accountOf = (email: string) =>
    store.accounts.find((account) => account.email.toLowerCase() === email.trim().toLowerCase());

  /** An account by what a user signs in with: its email address, or its user name, the address's part before the `@`. */
  const accountOfLogin = (login: string) =>
    accountOf(login)
      ?? store.accounts.find((account) => account.email.split('@')[0]?.toLowerCase() === login.trim().toLowerCase());

  return {
    onSession(listener) {
      listeners.add(listener);

      // As a backend does: not before the caller has what this returns.
      queueMicrotask(() => {
        if (listeners.has(listener)) {
          listener(session());
        }
      });

      return () => listeners.delete(listener);
    },

    userNames: true,

    signIn: (login, password) =>
      later(() => {
        const account = accountOfLogin(login);

        if (account?.password !== password) {
          throw new Error('Invalid login credentials');
        }

        account.lastSeen = new Date().toISOString();
        signInAs(account.id);
      }),

    signUp: (email, password) =>
      later(() => {
        if (accountOf(email)) {
          throw new Error('An account with this email address exists already.');
        }

        const account = {
          id: newId(),
          email: email.trim(),
          password,
          name: '',
          picture: '',
          lastSeen: new Date().toISOString(),
        };

        store.accounts.push(account);
        signInAs(account.id);
      }),

    signOut: () => later(() => signInAs(null)),

    // One page, so no other device.
    signOutElsewhere: () => later(() => {}),

    checkPassword: (email, password) => later(() => accountOf(email)?.password === password),

    changePassword: (password) =>
      later(() => {
        const userId = signedIn(store);

        store.accounts.find(({ id }) => id === userId)!.password = password;
      }),
  };
}
