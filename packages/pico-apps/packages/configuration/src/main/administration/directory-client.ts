import type { AdministrationHost } from '../host.js';
import type {
  AdministeredUser,
  AdministrationFailure,
  AppAccess,
  GroupChanges,
  UserChanges,
  UserGroup,
} from './api.js';
import { MIN_PASSWORD_LENGTH } from './api.js';

export type { Access, Directory, DirectoryClient };
export { createDirectoryClient, messageOf };

type Directory = {
  readonly users: readonly AdministeredUser[];
  readonly groups: readonly UserGroup[];
};

type Access = {
  readonly groups: readonly UserGroup[];
  readonly groupIds: readonly string[];
};

/** The users and groups of the server. Each of its functions rejects when it did not work. */
type DirectoryClient = {
  readonly load: (signal?: AbortSignal) => Promise<Directory>;
  /** Changes one, or without an id makes a new one. */
  readonly saveUser: (id: string | undefined, changes: UserChanges) => Promise<void>;
  readonly deleteUser: (id: string) => Promise<void>;
  readonly saveGroup: (id: string | undefined, changes: GroupChanges) => Promise<void>;
  readonly deleteGroup: (id: string) => Promise<void>;
  /** Every group, and the ids of those that may open the app (none: everybody). */
  readonly loadAccess: (appId: string) => Promise<Access>;
  readonly saveAccess: (appId: string, groupIds: readonly string[]) => Promise<void>;
};

const failureTexts: Readonly<Record<AdministrationFailure, string>> = {
  'invalid': 'Something is missing, too long or not an email address. A user name has no spaces.',
  'short-password': `The password needs at least ${MIN_PASSWORD_LENGTH} characters.`,
  'login-taken': 'Another user has this user name.',
  'name-taken': 'Another group has this name.',
  'built-in': 'This group cannot be changed.',
  'unknown-group': 'One of the groups is not there any more. Load the page again.',
  'only-group-of-app': 'An app is only for this group. Change that on the page of the app first.',
  'last-administrator': 'At least one administrator has to remain who may sign in.',
};

/** The server did not make the change, and says why. */
class RefusedError extends Error {}

function createDirectoryClient(host: AdministrationHost): DirectoryClient {
  const send = async (path: string, init?: RequestInit): Promise<Response> => {
    const response = await host.fetch(path, init);

    if (response.status === 403) {
      // No administrator any more: the shell without the administration.
      location.reload();
    }

    if (!response.ok) {
      throw await errorOf(response);
    }

    return response;
  };

  const save = async (path: string, id: string | undefined, changes: object): Promise<void> => {
    await send(id === undefined ? path : `${path}/${id}`, {
      method: id === undefined ? 'POST' : 'PATCH',
      body: JSON.stringify(changes),
    });
  };

  const remove = async (path: string): Promise<void> => {
    await send(path, { method: 'DELETE' });
  };

  return {
    load: async (signal) => {
      const init = signal === undefined ? {} : { signal };
      const [users, groups] = await Promise.all([send('/users', init), send('/groups', init)]);

      return { users: await users.json(), groups: await groups.json() } as Directory;
    },
    saveUser: (id, changes) => save('/users', id, changes),
    deleteUser: (id) => remove(`/users/${id}`),
    saveGroup: (id, changes) => save('/groups', id, changes),
    deleteGroup: (id) => remove(`/groups/${id}`),
    loadAccess: async (appId) => {
      const [groups, apps] = await Promise.all([send('/groups'), send('/apps')]);
      const access = await apps.json() as AppAccess;

      return { groups: await groups.json() as readonly UserGroup[], groupIds: access[appId] ?? [] };
    },
    saveAccess: async (appId, groupIds) => {
      await send(`/apps/${appId}`, { method: 'PUT', body: JSON.stringify({ groups: groupIds }) });
    },
  };
}

/** What to tell the user of an error of the client. */
function messageOf(error: unknown): string {
  return error instanceof RefusedError ? error.message : 'That did not work. Please try again.';
}

async function errorOf(response: Response): Promise<Error> {
  const { error } = await response.json().catch(() => ({})) as { error?: string };

  return error !== undefined && Object.hasOwn(failureTexts, error)
    ? new RefusedError(failureTexts[error as AdministrationFailure])
    : new Error(`The server answered ${response.status}.`);
}
