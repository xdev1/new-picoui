export type { FileCenterFailure, StorageAccess, StorageChanges, StorageLevel, StorageSettings };
export { EVERYBODY, PIECE_SIZE };

// What the app and its part of the server (`/api/file-center`) know of each other, beside the domain's types.

/** In place of a group's id: all users who may open the app. */
const EVERYBODY = 'everybody';

/** An upload is sent in pieces, each at most this long: the server takes no larger request. */
const PIECE_SIZE = 1024 * 1024;

/** What a group may do in a storage; the highest level of a user's groups counts. */
type StorageLevel = 'view' | 'edit';

/** The levels by the groups' ids (or `EVERYBODY`); a group that is not here has no access. */
type StorageAccess = Readonly<Partial<Record<string, StorageLevel>>>;

/** A storage as the administrators set it up. */
type StorageSettings = {
  readonly id: string;
  readonly name: string;
  readonly access: StorageAccess;
};

/** Only the given keys change; a new storage needs a name. */
type StorageChanges = Partial<Pick<StorageSettings, 'name' | 'access'>>;

/** Why a request was refused: the `error` of the answer. */
type FileCenterFailure =
  | 'invalid'
  // Not there, or not for this user: the answer does not tell which.
  | 'not-found'
  | 'read-only'
  | 'name-taken'
  // Into the root, or a storage itself: only an administrator sets the storages up.
  | 'storage'
  | 'into-itself'
  | 'parent-in-trash'
  // The upload has not arrived completely.
  | 'incomplete';
