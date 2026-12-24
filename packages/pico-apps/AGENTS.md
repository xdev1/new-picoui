# pico:apps

pico:apps (`pico-apps`): independent apps in one shell, with one navigation, one user, one look and one language. The
shell is this package's `src/main/`, its server `src/server/`; the apps are in `packages/`, what both know of each other in `packages/app-api/`.

- picoui's conventions apply (`../picoui/CONVENTIONS.md`).
- Private workspaces of the root, never published.
- Commands: `npm run apps` in the root (builds the separate apps, then serves the shell with its API; sign in as `ada`,
  password `ada`); here `npm run build` (`dist/client/` and `dist/server/`), `npm start` and `npm run save-user` (see
  "The server"), `npm test` (plain Node), `npm run test:browser` (Chromium).

## The apps

- An app is a module that exports `app`, made by `defineApp({ element })` of `app-api`: a custom element class, not
  registered. The shell registers it (`pico-app-<id>`), sets its `host` and connects it, one app at a time.
- Two ways an app gets into the shell, and only its `load` differs (`src/main/app-list.ts`):
  - Built together with the shell: a workspace it imports as a chunk of its own (`builtInApps`; `packages/notes/`,
    and the file center, which stays in `picoui-demo-apps`: the explorer shows it too).
  - With a build of its own, any framework: an entry of `public/apps.json`, loaded by its `module`'s URL
    (`packages/world-clock/`). Adding or updating one needs no build of the shell.
- What the shell shows before an app is loaded is its manifest (`AppManifest`): a module `manifest` of its own in a
  built-in app, the entry of `apps.json` for any other. So `defineApp()` has none of it.
- The rule: an app imports neither the shell nor another app, only `app-api` (`src/test/independence.server.test.ts`).
  What it needs of another app is a URL (`host.open('/notes/new?title=…')`).
- An app's settings are a second element of the app (`defineApp({ element, settings })`, optional), of any framework like
  the first, with the same host. The app "Settings" shows it on the app's page, `/settings/apps/<id>`; a choice applies at once, no "Save".
  - Both keep them by `host.settings` (`load()`, `save(changes)`): an object per user and app on the server, for every
    app, also one with a build of its own. `save()` changes only the given keys, so two tabs do not undo each other.
  - The app loads them when it starts: the two elements are never shown together.
  - The shell registers it as `pico-settings-<id>`.
- `app-api` has a version (`API_VERSION`), which `defineApp()` puts into the app: raised by a change that breaks apps
  built before. The shell does not start an app of another version, and says so.
- A separate app has its own copy of picoui. Its elements get nothing from the shell's provider, and the tags `ui-…`
  are the shell's: so it registers picoui's elements under tags of its own, with a provider of its own for `host.theme`
  and `host.locale` (React's and Vue's components do the first by themselves).
- An app's data on the server: `host.fetch(path, init)`, a request to the app's own part, `/api/<id><path>`. The part is
  a module `server` of the app (`defineAppServer({ setUp, fetch, removeUser })` of `app-api/server`), listed in
  `src/server/app-servers.ts`: the web's `Request` and `Response`, the signed-in user, and a database of the app's own.
  Only for apps built together with the shell.
  - `removeUser` deletes what the app has of a user who is being deleted (optional: an app without data of its users).
  - It gets no request without a signed-in user, and never answers 401: that is the server's own (see "The sign-in").
- An app in `apps.json` runs with all rights of the page: only trusted ones belong there.

## The shell

- Plain TypeScript on picoui's elements, no framework: none is favored.
- The URLs are real paths. The first segment is the app (`/notes`), the rest the app's own; `/` is the start page. A
  server answers every path with the shell's page, except its files, `/assets/`, `/apps/`, `/apps.json`, and `/api/` (so `api`, `apps`,
  `assets`, `session` and `settings` are no ids of apps: `reservedIds`).
  - An app changes its part by the browser's history, and follows `popstate`. The shell fires that event too when it
    leads to a URL itself (`openUrl()`).
- An app that cannot be loaded or made shows a status view in its place; the shell and the other apps keep running.
  "Try again" loads the page anew: a browser keeps a module's failed load as long as the page lives.
  - An error after that (in the app's `connectedCallback` or its rendering) is the app's own to show.
- The settings (the language, the color scheme, the theme, the accent color) are those of the app
  "Settings", its subject "Appearance"; the gear in the top bar leads there; for an administrator it is a menu of
  that app and "Administration". So these two are not among the others. The shell keeps them (`src/main/session.ts`) and gives that app
  what it needs for it (`getAppearance()`, `updateAppearance()`). A choice applies at once, no "Save", and is saved on
  the server with the user.
  - The theme is one of picoui's ready ones; the accent is the user's in each of them.
  - The browser keeps the last ones too (`pico-apps-settings`): the look and the language of the sign-in, and the start of a
    user who has none yet.
  - The accent is in the theme, so it reaches every app by `host.theme`; no custom property of the page.
- Its texts: `locales/`, MessageFormat 2 by i18next, like picoui's own.
- Tests: `src/test/`. The browser tests start the development server and drive it by Playwright, as they need real URLs:
  `browser-fixture.ts`, a server with data of its own per file, a new signed-in user per test.

## The sign-in

- A user name and a password of pico:apps' own (`src/main/sign-in.ts`), before anything else is shown.
- A dialog as large as the window: so it also comes over a running app when the session has ended meanwhile. What is
  shown and typed stays, and the request that found out is sent again (`src/main/connection.ts`), so an app notices
  nothing.
- Each request names the user its page is of (`Pico-Apps-User`). Somebody else signed in in another tab: the server takes
  it as an ended session, so nothing of one user gets to the other. When somebody else signs in over a page, it loads
  anew.
- A locked user is told so, but only with the right password: nobody else learns it.
- "Sign out" (the user's menu) ends the app first, waits for what it still saves (at most 5 s), then ends the session.

## The server

- `src/server/`: Node's own `http`, `node:sqlite` and `node:crypto`, no dependency. It answers `/api/` (`api-server.ts`, on
  the web's `Request` and `Response`) and has the built shell's files (`static-files.ts`).
- `/api/session`: GET who is signed in (else `null`), POST the sign-in, DELETE its end; `/api/settings`: PUT;
  `/api/settings/<app>`: GET, PATCH, an app's (`host.settings`, at most 20,000 characters);
  `/api/<app>/…`: the apps' parts.
- `/api/administration/users` and `/groups`: GET, POST, and with an id PATCH and DELETE; `/apps`: GET the groups of each
  app that is limited, `/apps/<id>`: PUT them; 403 for anybody who is not in the
  group `administrators`, asked anew with each request (`administration.ts`, `user-directory.ts`).
  - A change is made as a whole or not at all, and never one that leaves no administrator who may sign in.
  - A user who is locked or gets a new password is signed out everywhere.
- An app that is only for some groups: anybody else gets 403 from its part and its settings, at once, and `/api/session`
  names it in `closedApps`, so the shell leaves it out from the next load of the page on.
  - It is never opened to everybody by the way: a group that is an app's only one is not deleted.
  - The code of an app is no secret: its files are served to everybody.
- `shell.db` is brought up to date when it is opened (`shell-database.ts`): a change of its tables is a new step there,
  never a change of an old one.
- To run it: `npm run build`, then `PICO_APPS_DATA=/var/lib/pico-apps npm start`. The environment:
  - `PICO_APPS_DATA`: the folder of the databases (`shell.db`, `apps/<id>.db`); no default, so no user's data ends in
    a folder of the build.
  - `PORT` (`3000`) and `HOST` (`127.0.0.1`: only this computer). Others reach it through a proxy with `https`, which
    passes the `Host` header on.
  - `PICO_APPS_URL`: the address the users see; with `https` the cookie is `Secure`.
- Its first administrator is made by `PICO_APPS_DATA=… npm run save-user -- ada "Ada Lovelace" --administrator`, which asks
  for the password (at least 8 characters); the others in the administration. A user who is there gets the name and the password, and is signed out everywhere.
- Passwords: scrypt with a salt each. Ten wrong ones for a name: none counts for a quarter of an hour (in memory, by
  the name: behind a proxy every address is the same).
- A session: 30 days, a random token in an `HttpOnly`, `SameSite=Lax` cookie; the database has only its hash.
- A request that changes something is refused when a page of another origin made it (`Sec-Fetch-Site`, else `Origin`).
- While developing it runs in Vite's process (the plugin `api` of `vite.config.ts`, `dev-server.ts`), and starts anew
  after a change of its code. Its data is in `.generated/data/`; the administrator `ada` is made there, so never point it to real
  data.
