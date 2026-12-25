import type { DatabaseSync } from 'node:sqlite';

import type { AppUser } from './index.js';

export type { AppAdministrationContext, AppRequestContext, AppServer };
export { defineAppServer };

/** What the server gives an app's part with a request of its administration. */
type AppAdministrationContext = {
  /** What follows the app's part of the URL (`/api/notes`), e.g. `/n1`; `''` for that itself. */
  readonly path: string;
  /** Who is signed in; without anybody the app gets no request. */
  readonly user: AppUser;
  /** The app's own. It has the data of all users: each query names the user. */
  readonly database: DatabaseSync;
  /** The path of a folder of the app's own, for what is too large for the database. */
  readonly folder: string;
};

/** What the server gives an app's part with each request. */
type AppRequestContext = AppAdministrationContext & {
  readonly user: {
    /** Whether the user has one of the app's permissions (`permissions` of its manifest), as of now. */
    readonly may: (permission: string) => boolean;
  };
  /** The ids of the user's groups, as they are now. */
  readonly groupIds: readonly string[];
};

/** An app's part of the server, for `/api/<id>` and everything below. */
type AppServer = {
  /**
   * Creates or updates the tables; called once, before the first request. `folder` is only a path:
   * an app that needs it makes it here.
   */
  readonly setUp: (database: DatabaseSync, folder: string) => void;
  /**
   * Answers a request, whose body has at most 1 MiB. Not with the status 401, which is the server's
   * own: nobody is signed in. What it throws is a 500, and logged.
   */
  readonly fetch: (request: Request, context: AppRequestContext) => Response | Promise<Response>;
  /**
   * Answers a request of the app's `administration` element, like `fetch`. The server has checked
   * that the user is an administrator, who need not be one who may open the app. Left out: the app
   * has nothing to administer.
   */
  readonly administer?: (request: Request, context: AppAdministrationContext) => Response | Promise<Response>;
  /**
   * Removes all the app has of a user, who is being deleted. When it throws, the user stays. Left
   * out: the app keeps nothing of its users.
   */
  readonly removeUser?: (userId: string, database: DatabaseSync) => void;
};

/** An app's part of the server; the module exports it as `server`. */
const defineAppServer = (server: AppServer): AppServer => server;
