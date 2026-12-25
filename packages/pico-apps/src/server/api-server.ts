import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { AppUser } from 'app-api';
import type { AppServer } from 'app-api/server';

import { AccountStore, SESSION_SECONDS } from './account-store.js';
import { answerAdministration } from './administration.js';
import { openDatabase } from './databases.js';
import { bodyOf, isAppId, statusOf } from './http.js';
import { SignInLimit } from './sign-in-limit.js';

export type { ApiServerConfig };
export { ApiServer };

type ApiServerConfig = {
  /** Where the databases are. */
  readonly dataFolder: string;
  readonly apps: Readonly<Record<string, AppServer>>;
  /** Whether the shell's address is `https`: then the browser sends the cookie nowhere else. */
  readonly isSecure: boolean;
};

const COOKIE = 'pico-apps-session';
const USER_HEADER = 'Pico-Apps-User';
const MAX_SETTINGS_LENGTH = 2000;
const MAX_APP_SETTINGS_LENGTH = 20_000;
const MAX_CREDENTIAL_LENGTH = 1000;

const safeMethods: readonly string[] = ['GET', 'HEAD'];

/** Answers every request below `/api/`: the session, the shell's settings, the administration, and the apps' parts. */
class ApiServer {
  readonly accounts: AccountStore;

  readonly #config: ApiServerConfig;
  readonly #limit = new SignInLimit();
  readonly #databases = new Map<string, DatabaseSync>();

  constructor(config: ApiServerConfig) {
    this.#config = config;
    this.accounts = new AccountStore(config.dataFolder);
  }

  async fetch(request: Request): Promise<Response> {
    try {
      const response = await this.#answer(request);

      // Somebody's data: no cache keeps it.
      response.headers.set('Cache-Control', 'no-store');

      return response;
    } catch (error) {
      console.error(`${request.method} ${new URL(request.url).pathname} failed.`, error);

      return statusOf(500);
    }
  }

  close(): void {
    this.accounts.close();
    this.#databases.forEach((database) => database.close());
  }

  async #answer(request: Request): Promise<Response> {
    if (!safeMethods.includes(request.method) && isFromAnotherSite(request)) {
      return statusOf(403);
    }

    const { pathname } = new URL(request.url);
    const [, name = '', path = ''] = /^\/api\/([^/]+)(\/.*)?$/.exec(pathname) ?? [];
    const token = tokenOf(request);
    const account = token === undefined ? undefined : this.accounts.findSession(token);

    if (name === 'session' && path === '') {
      switch (request.method) {
        case 'GET':
          return Response.json(account ?? null);
        case 'POST':
          return this.#signIn(request);
        case 'DELETE':
          return this.#signOut(token);
        default:
          return statusOf(405);
      }
    }

    // Also for a page of another user than the cookie's: somebody signed in in another tab since.
    if (account === undefined || account.user.id !== (request.headers.get(USER_HEADER) ?? account.user.id)) {
      return statusOf(401);
    }

    if (name === 'settings' && path === '') {
      return request.method === 'PUT' ? this.#saveSettings(request, account.user.id) : statusOf(405);
    }

    if (name === 'settings') {
      const appId = path.slice(1);

      return account.closedApps.includes(appId)
        ? statusOf(403)
        : this.#answerAppSettings(request, account.user.id, appId);
    }

    if (name === 'administration') {
      return account.isAdministrator ? this.#answerAdministration(request, path, account.user) : statusOf(403);
    }

    const app = this.#appOf(name);

    if (app === undefined) {
      return statusOf(404);
    }

    return account.closedApps.includes(name)
      ? statusOf(403)
      : app.fetch(request, {
        path,
        user: {
          ...account.user,
          may: (permission) => account.permissions.includes(`${name}/${permission}`),
        },
        groupIds: this.accounts.listGroupIds(account.user.id),
        database: this.#databaseOf(name, app),
        folder: this.#folderOf(name),
      });
  }

  // `/apps/<id>/…` is the app's own part, everything else the shell's.
  async #answerAdministration(request: Request, path: string, user: AppUser): Promise<Response> {
    const [, appId, appPath] = /^\/apps\/([^/]+)(\/.*)$/.exec(path) ?? [];

    if (appId === undefined || appPath === undefined) {
      return answerAdministration(request, {
        path,
        directory: this.accounts.directory,
        removeAppData: (userId) => this.#removeAppData(userId),
      });
    }

    const app = this.#appOf(appId);

    return app?.administer === undefined ? statusOf(404) : app.administer(request, {
      path: appPath,
      user,
      database: this.#databaseOf(appId, app),
      folder: this.#folderOf(appId),
    });
  }

  #appOf(id: string): AppServer | undefined {
    return Object.hasOwn(this.#config.apps, id) ? this.#config.apps[id] : undefined;
  }

  async #signIn(request: Request): Promise<Response> {
    const { login, password } = await bodyOf(request);

    if (!isCredential(login) || !isCredential(password)) {
      return statusOf(400);
    }

    if (this.#limit.isReached(login)) {
      return statusOf(429);
    }

    this.#limit.count(login);

    const account = await this.accounts.findAccount(login, password);

    if (account === undefined) {
      return statusOf(401);
    }

    this.#limit.reset(login);

    if (account === 'locked') {
      return statusOf(403);
    }

    const response = Response.json(account);

    response.headers.set('Set-Cookie', this.#cookieOf(this.accounts.startSession(account.user.id), SESSION_SECONDS));

    return response;
  }

  #signOut(token: string | undefined): Response {
    if (token !== undefined) {
      this.accounts.endSession(token);
    }

    const response = statusOf(204);

    response.headers.set('Set-Cookie', this.#cookieOf('', 0));

    return response;
  }

  async #saveSettings(request: Request, userId: string): Promise<Response> {
    const settings = await bodyOf(request);

    if (JSON.stringify(settings).length > MAX_SETTINGS_LENGTH) {
      return statusOf(400);
    }

    // What they mean only the shell knows, which checks them when it reads them.
    this.accounts.saveSettings(userId, settings);

    return statusOf(204);
  }

  async #answerAppSettings(request: Request, userId: string, appId: string): Promise<Response> {
    if (!isAppId(appId)) {
      return statusOf(404);
    }

    if (request.method === 'GET') {
      return Response.json(this.accounts.findAppSettings(userId, appId));
    }

    if (request.method !== 'PATCH') {
      return statusOf(405);
    }

    const changes = await bodyOf(request);

    // Read after the body, so nothing comes between: only the given keys change, whatever another tab saved.
    const settings = { ...this.accounts.findAppSettings(userId, appId), ...changes };

    if (JSON.stringify(settings).length > MAX_APP_SETTINGS_LENGTH) {
      return statusOf(413);
    }

    this.accounts.saveAppSettings(userId, appId, settings);

    return statusOf(204);
  }

  #removeAppData(userId: string): void {
    for (const [id, app] of Object.entries(this.#config.apps)) {
      app.removeUser?.(userId, this.#databaseOf(id, app));
    }
  }

  #databaseOf(id: string, app: AppServer): DatabaseSync {
    let database = this.#databases.get(id);

    if (database === undefined) {
      database = openDatabase(join(this.#config.dataFolder, 'apps', `${id}.db`));
      app.setUp(database, this.#folderOf(id));
      this.#databases.set(id, database);
    }

    return database;
  }

  #folderOf(appId: string): string {
    return join(this.#config.dataFolder, 'apps', appId);
  }

  #cookieOf(token: string, seconds: number): string {
    const secure = this.#config.isSecure ? '; Secure' : '';

    return `${COOKIE}=${token}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Lax${secure}`;
  }
}

const isCredential = (value: unknown): value is string =>
  typeof value === 'string' && value !== '' && value.length <= MAX_CREDENTIAL_LENGTH;

function tokenOf(request: Request): string | undefined {
  return request.headers.get('Cookie')?.split('; ').find((each) => each.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
}

// Whether a page of another origin made the request: the browser says so itself (`Sec-Fetch-Site`; not without
// `https`, there the origin does). Without either no browser made it, so nobody's cookie is misused.
function isFromAnotherSite(request: Request): boolean {
  const site = request.headers.get('Sec-Fetch-Site');
  const origin = request.headers.get('Origin');

  if (site !== null) {
    return site !== 'same-origin' && site !== 'none';
  }

  return origin !== null && (!URL.canParse(origin) || new URL(origin).host !== request.headers.get('Host'));
}
