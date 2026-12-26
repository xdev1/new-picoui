export type { Profile };

/** What the shell and the apps show of an account. */
type Profile = {
  name: string;
  /** The URL of a picture; `''`: none. */
  picture: string;
};
