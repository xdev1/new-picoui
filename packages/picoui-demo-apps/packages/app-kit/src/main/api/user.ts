export type { CurrentUser, UserProvider };

/** The signed-in user. */
type CurrentUser = {
  readonly id: string;
  readonly name: string;
  readonly email?: string;
  /** A URL of a picture. */
  readonly picture?: string;
};

/** The current user: the top bar's user and its menu. The rights come with the records, never from here. */
type UserProvider = {
  /** `null` when signed out. */
  current(): CurrentUser | null;
  /** Reports a change of the user; returns the function that ends the subscription. */
  onChange(listener: () => void): () => void;
  signOut?(): void | Promise<void>;
};
