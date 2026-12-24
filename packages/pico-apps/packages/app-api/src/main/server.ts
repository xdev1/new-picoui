import type { DatabaseSync } from 'node:sqlite';

import type { AppUser } from './index.js';

export type { AppRequestContext, AppServer };
export { defineAppServer };

/** What the server gives an app's part with each request. */
type AppRequestContext = {
  /** What follows the app's part of the URL (`/api/notes`), e.g. `/n1`; `''` for that itself. */
  readonly path: string;
  /** Who is signed in; without anybody the app gets no request. */
  readonly user: AppUser;
  /** The app's own. It has the data of all users: each query names the user. */
  readonly database: DatabaseSync;
};

/** An app's part of the server, for `/api/<id>` and everything below. */
type AppServer = {
  /** Creates or updates the tables; called once, before the first request. */
  readonly setUp: (database: DatabaseSync) => void;
  /**
   * Answers a request. Not with the status 401, which is the server's own: nobody is signed in.
   * What it throws is a 500, and logged.
   */
  readonly fetch: (request: Request, context: AppRequestContext) => Response | Promise<Response>;
  /**
   * Removes all the app has of a user, who is being deleted. When it throws, the user stays. Left
   * out: the app keeps nothing of its users.
   */
  readonly removeUser?: (userId: string, database: DatabaseSync) => void;
};

/** An app's part of the server; the module exports it as `server`. */
const defineAppServer = (server: AppServer): AppServer => server;
