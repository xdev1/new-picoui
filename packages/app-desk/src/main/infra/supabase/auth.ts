import type { SupabaseClient } from '@supabase/supabase-js';

import type { AuthPort } from '../../ports.js';
import { voidOf } from './client.js';

export { authOf };

/** The accounts of Supabase Auth: an email address and a password. */
function authOf(client: SupabaseClient): AuthPort {
  return {
    onSession(listener) {
      // Called at once with the session the browser kept, then with each sign-in and sign-out.
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        listener(session ? { user: { id: session.user.id, email: session.user.email ?? '' } } : null);
      });

      return () => data.subscription.unsubscribe();
    },

    // Supabase Auth knows an account by its email address only.
    userNames: false,

    async signIn(email, password) {
      voidOf(await client.auth.signInWithPassword({ email, password }));
    },

    async signUp(email, password) {
      voidOf(await client.auth.signUp({ email, password }));
    },

    async signOut() {
      voidOf(await client.auth.signOut());
    },

    async signOutElsewhere() {
      voidOf(await client.auth.signOut({ scope: 'others' }));
    },

    async checkPassword(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });

      return error === null;
    },

    async changePassword(password) {
      voidOf(await client.auth.updateUser({ password }));
    },
  };
}
