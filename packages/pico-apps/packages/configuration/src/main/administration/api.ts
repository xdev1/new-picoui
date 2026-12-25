export type { AdministeredUser, AdministrationFailure, AppAccess, GroupChanges, UserChanges, UserGroup };
export { ADMINISTRATORS, MIN_PASSWORD_LENGTH };

// What the administration and its part of the server (`/api/administration`) know of each other.

/** The id of the group whose members may open the administration; it is always there. */
const ADMINISTRATORS = 'administrators';

const MIN_PASSWORD_LENGTH = 8;

type AdministeredUser = {
  readonly id: string;
  /** The name to sign in with. */
  readonly login: string;
  readonly name: string;
  /** `''`: none. */
  readonly email: string;
  /** The ids of the groups. */
  readonly groups: readonly string[];
  /** ISO 8601; `null`: never. */
  readonly lastSignIn: string | null;
  /** May not sign in. */
  readonly isLocked: boolean;
};

/** What a request gives of a user; a new one needs a login, a name and a password. */
type UserChanges = Partial<Pick<AdministeredUser, 'login' | 'name' | 'email' | 'groups' | 'isLocked'>> & {
  readonly password?: string;
};

type UserGroup = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** Only its members and its permissions can be changed. */
  readonly isBuiltIn: boolean;
  /** The ids of the users. */
  readonly members: readonly string[];
  /** What its members may do in the apps, each as `<app>/<permission>` (`notes/publish`). */
  readonly permissions: readonly string[];
};

/** What a request gives of a group; a new one needs a name. */
type GroupChanges = Partial<Pick<UserGroup, 'name' | 'description' | 'members' | 'permissions'>>;

/**
 * The ids of the groups that may open an app, by the app's id, none of them an empty list; an app that
 * is not here is open to everybody.
 */
type AppAccess = Readonly<Partial<Record<string, readonly string[]>>>;

/** Why a change was not made: the `error` of the answer. */
type AdministrationFailure =
  | 'invalid'
  | 'short-password'
  | 'login-taken'
  | 'name-taken'
  | 'built-in'
  | 'unknown-group'
  | 'only-group-of-app'
  | 'last-administrator';
