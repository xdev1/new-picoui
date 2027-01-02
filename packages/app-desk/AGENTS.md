# App Desk

App Desk (`app-desk`): a shell for business apps that are installed and uninstalled at run time, the next form of
pico:apps (`../pico-apps`, which stays as it is until App Desk has caught up).

- Private workspace of the root, never published.
- Commands: `npm run desk` in the root (the shell, port 5180), `npm run desk:memory` (the same in the page's memory); here `npm run build`, `npm run typecheck`.
  - `npm run loc` (in the root: `npm run loc:desk`; `scripts/loc.ts`, with `sloc`): the lines of code, a table of
    the shell (a row per file, then its migrations), one of the apps (each without its infra and with it) and one of the
    whole package; `npm run loc:files`: one row per file.
    - A migration and a function belong to the app whose id their name starts with (`…_organizer_mail.sql`,
      `files-gateway`), else to the shell.
    - An app's infra: what is behind its client: its Edge Functions, its migrations and, for the organizer, its
      made-up data and sources (`infra/`).
    - The organizer's rows have the app itself too, which its folder here only wraps: its folder of
      `picoui-demo-apps` (the script's `wrapped`).

## Phase 1

A prototype, to find out what App Desk should be. It is as fast to write as possible, and may be thrown away.

- The shell is behind ports (see "The backend"), and so are its apps.
- The exception to `CONVENTIONS.md`: no test and no explorer example per change of an API. A test only where
  something would break unnoticed (see "The tests").
- The texts are English, in the code: no `locales/` yet.
- picoui's other conventions apply (`../picoui/CONVENTIONS.md`).

## The backend

- Hexagonal: the shell asks its backend only through ports (`src/main/ports.ts`, `Backend`), a port per subject
  (`auth`, `tenants`, `members`, `groups`, `catalog`, `profiles`, `settings`, `navigation`, `dashboard`, `events`,
  `files`), each a set of use cases (`members.find(tenantId, query)`, `tenants.install(tenantId, appId)`), not tables
  or queries.
  - A port's method rejects with an `Error` whose message the page shows; it gives no backend's own types.
  - The shell's modules have the types and the rules that need no backend (`tenants.ts`: `slugOf`; `navigation.ts`:
    `placementsOf`; `events.ts`: who listens to what), the pages call the ports (`backend().members.find(…)`).
- An adapter implements all ports for one backend, in `src/main/infra/<name>/` (`createBackend()` of its
  `index.ts`), a file per subject. Nothing outside `infra/` imports from it, but `backend.ts`.
  - `infra/supabase/`: the Supabase instance (its client, Auth, Storage, Realtime, the database's functions). The
    only code of the shell that knows Supabase.
  - `infra/in-memory/`: everything in the page's memory (`store.ts`), gone with the page: for a demo without a
    server. A made-up instance (`createStore()`): an operator who is signed in from the start
    (`admin@example.test`, password `admin`: an administrator of the first workspace), one of its plain members
    to sign in as (`member@example.test`, password `member`), two workspaces, members and groups; every other
    made-up account's password is `demo`.
    - It has user names (`auth.userNames`): an account's is its address's part before the `@`, so `admin` and
      `member` sign in by that word alone. The sign-in's field is then "Username or email", a text field; on
      Supabase, which knows an account by its address only, it stays the email field.
      The first workspace also starts with events of the last days, some of them addressed to the operator and
      part of those unread: its activity and its notifications.
      It keeps the rules the database has (who may what, what is refused), and answers a moment later, so the pages
      load as they would.
    - Its catalog starts with the apps that have an adapter for the page's memory (`demoApps` of its `index.ts`),
      registered from their modules and installed in the first workspace. The shell's other apps (Office) come
      with the operator's start, like on any backend, not installed; such an app says when it is opened that it
      cannot run there.
- `backend.ts` is the one place that names an adapter: `VITE_BACKEND=in-memory` chooses that one when the shell is
  built or served, else Supabase's. The build has only the chosen adapter (so no Supabase client in a demo).
  `backend()` gives the ports; `hasBackend()` is `false` while Supabase's adapter lacks its configuration.
- An app has ports of its own, and an adapter of them for each kind of backend: the shell knows no app's data.
  - `host.backend` (`AppBackend`, the adapter's `apps`) says what the app runs on: `{ kind: 'supabase', client }`
    or `{ kind: 'in-memory' }`.
  - In the app's folder: `ports.ts` (the ports, and the function that gives them for a host, which loads only the
    adapter of the host's backend), `infra/supabase.ts`, `infra/in-memory.ts`. The app's elements and cards ask
    only its ports.
  - In memory an app keeps its data itself, in its adapter's module, with what a new user starts with; gone with
    the page, and not with the app when it is uninstalled.
- `backend.ts` waits for its adapter while it is loaded (a top-level `await`), so nothing an adapter imports may
  import `backend.ts`: `apps.ts` does not.

## The tests

- `npm run test:browser` (the root's runs it too): the whole shell in Chromium, driven by Playwright, on the
  backend in the page's memory: no server and no database. The ports make that possible; what the Supabase
  adapters and the database's rules do is not tested by it.
- `src/test/browser-fixture.ts`: the development server on a port of its own with `VITE_BACKEND=in-memory`, and a
  page per test. A page is a made-up instance of its own, so no test sees another's changes; loading a page anew
  puts it back to its start, so a test that changed something goes on by clicks only.
- What they check, by role and name, as a user does:
  - `shell.browser.test.ts`: the workspaces, the navigation and the tasks, unknown paths, a member without the
    administration, signing out and in, uninstalling an app, the apps registered at an operator's start; an app left at a place is found there
    again; an app registered by its URL (`viewer-app.ts`, made up for it, through the catalog's port), installed, and offered by Files for
    the files it opens.
  - `apps.browser.test.ts`: each app shows its data and takes one change of the user; its URL follows its places
    and leads there again, an unknown one says so; the dashboard's cards, numbers and actions.
  - `modes.browser.test.ts`: how an instance is run: one workspace (its start, no list of workspaces), fixed apps
    (every app in every workspace, nothing to install or uninstall, no catalog).
- No page may report an error (`errors` of the fixture).
- A new app gets a test there, with its adapter for the page's memory.

## The build

- `npm run build` (Vite): the shell, and each app of `apps/` as a module of its own with a fixed name
  (`apps/notes.js`), which the shell loads by its URL like any app: registered as `/apps/notes.js` where the
  development server has `/apps/notes/index.ts`. The shell and the apps share their chunks, so Lit and picoui are
  in the page once.
- The shell works in any folder (Vite's `--base`): `base.ts` (`pathOf()`, `urlOf()`) is the one place that knows
  it; every path elsewhere is the shell's own (`acme/notes`). The manifest's addresses are relative.
- `demo-apps.ts`: App Desk's entry in picoui's explorer, a link to its demo (`VITE_APP_DESK_URL`) or, with the
  development server, to `http://localhost:5180/`.
- The demo: a build with `VITE_BACKEND=in-memory`, part of the repository's site for GitHub Pages (the root's
  `npm run build:pages`), in its folder `app-desk/`.
  - Its catalog's apps are the built modules (`moduleOf()` of `infra/in-memory/index.ts`).
  - Such a server has only files, and the shell's paths are none: the site's `404.html` is the shell's page (a
    copy of its `index.html`), which reads the path. So a deep link and a reload work, with the status 404.

## The stack

- Lit, without decorators: the reactive properties in `static properties`, each declared as a field (`declare`) and
  given its start value in the constructor. A class field with a value would hide Lit's accessor.
- picoui's elements for everything shown; the page's `<ui-app-root>` is in `index.html`, around `<app-desk>`.
- Supabase (`@supabase/supabase-js`), behind the ports: the sign-in (Supabase Auth, an email address and a
  password).
  - The instance: `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` in `.env.local` (not tracked; `.env.example`). Without
    them the page says so.
  - `supabase/`: the Supabase CLI's project (its id still `pico-apps`: the local instance's containers and data
    are named by it), with the migrations. The CLI's commands run in this package's folder.
  - A new migration is applied by `supabase migration up`; `supabase db reset` builds the local database anew from
    all of them, without its data.

## Installable

- A web app that the browser offers to install (a phone's home screen, a desktop's app window): the manifest
  `public/manifest.webmanifest` (the name, `display: standalone`, the icons), linked by `index.html` with the
  icons and the bars' color.
- Its start and scope are `/`: the shell opens where the user's setting `start` says, as in the browser.
- The icons (`public/icons/`): picoui's default logo, white on the top bar's dark ground; an SVG, PNGs of 192 and
  512 pixels, one with room around the logo for a mask (`maskable`), and one for iOS's home screen.
- No service worker: nothing works without the network (every page asks Supabase), and the browsers install
  without one. So no offline page, no cache of the shell and no push notifications.

## The tenants

- Multi-tenant: a tenant is one organization on the instance, with its own members, installed apps and data. The users
  read "workspace"; the code and the tables say `tenant`.
- Shared tables: every table with a tenant's data has `tenant_id`, and row-level rules that ask for the user's
  membership (`private.is_member()`, `private.is_admin()`, `private.is_operator()`). The rules protect, not the pages.
- The URL's first segment is the tenant (its `slug`), the second the app: `/acme/notes/42`, `/acme` the tenant's start
  page (the cockpit's cards), `/` the user's tenants (with only one: straight into it). The shell's own pages have
  `desk` there: `/desk/settings`, `/acme/desk/admin/…` (the tenant's administration).
- The administration (the top bar's "Administration", `admin-page.ts`): a frame of subjects like the
  personal settings'. "Workspace" has the shell's own pages (`/acme/desk/admin/workspace/overview`, `…/apps`,
  `…/navigation`, `…/members`, `…/groups`); "App settings" has an entry per installed app with an administration of its own
  (`/acme/desk/admin/app-settings/<app id>`, see "The apps"): one subject for all apps, none per app, and none
  without such an app. Only for the tenant's administrators.
  - "Overview": the tenant's numbers as card buttons (picoui's, the number its heading, enlarged through its
    part), each leading to its page and saying so at its top end (the page's name and an arrow, in the card
    button's slot `end`), and its name to change; its address and
    the day it was made to read.
    - The members' card has two lines below its number: "Members", then how many of them are administrators (a
      line break in the description, `white-space: pre-line` on the card button's part).
    - Also the top bar's texts in the tenant (`tenants.headline`, `subheadline`; at most 60 characters): empty,
      the shell's own, "App Desk" and the tenant's name.
    - And "Keep apps open" (see "The shell's bars").
    - "Language and region": the language, the formats and the time zone of the tenant's members who chose none
      of their own (`tenants.language`, `region`, `time_zone`; see "The user's settings").
  - No data table is striped, in the shell and in every app (no `striped`): the row under the pointer and the
    selected rows are the only grounds.
  - "Apps", "Members" and "Groups" are data tables that use what the table has, not lists of their own: its
    search, its sorting, its filters (an installed app's audience; a member's role and group), the columns to
    hide.
    - A tenant may have thousands of members and many groups: "Members" and "Groups" are paged, searched,
      filtered and sorted by the database (`find_members()`, `find_groups()`), and nothing loads all of them.
      Where one is chosen, an autocomplete field asks the database for the typed text: a member for a group,
      the groups an app is for, the group of the members' filter. The overview's numbers are counted by the
      database (`tenant_counts()`); the shell reads only the user's own groups.
    - "Apps" loads all its rows, and the table's `localPage()` does the rest: a catalog has few apps.
    - "Apps": two tabs, "Installed" and "Available", each with its count and its own columns, filters and
      actions. A row's details have what the columns do not
      (its id, its module, what needs it). A row's actions are icons; the toolbar has them with their labels for
      the chosen rows: several apps are installed or uninstalled at once, an app that another chosen one needs
      after it. The
      table is compact.
      - "Installed" is in the top bar's order, and a row is moved by its handle (or Alt and an arrow): the app has
        that place in the bar's order, saved at once, and keeps its menu and its folder; the same order as the page
        "Navigation" has. Rows that are moved are not sorted, so only "Available" sorts by its columns, by the
        name at first. So each tab has a table of its own, both in the page, the tab's one shown.
    - "Members": two tabs over one table, "Members" and "Former members", each with its count, like "Apps". A
      picture or initials before the name, the role and the groups as badges; "Member since" and "Last sign-in"
      (the account's, Supabase Auth's), "Added by" hidden at first. A row's details have what the columns do
      not, and the installed apps the member may use. The table is compact, a row's actions icons.
      - When a member was added and by whom is kept with the membership (`added_at`, `added_by`; unknown for
        older ones); these and the last sign-in are given only to the tenant's administrators.
      - The filters: the name (a text the name has; the search also reads the email address), and for the members
        their role and a group.
      - "Add member" is the table's general action, its primary button.
      - Several members at once (the toolbar, for the chosen rows): "Add to group", "Remove from group" (each
        asks for the group) as subtle buttons, "Role" (a menu) outlined, "Remove" outlined in the danger color. The
        user's own row is left out of what would take their administration away. The former ones: "Add again".
      - A member's edit form (the row's "Edit", a click on the name, a double click): a form dialog with
        who it is to read (the picture, the name and the email address are the account's own), the role and the
        groups the member is in. Both are saved together (`save_member()`). The user's own role is not to change;
        a former member has no form.
    - "Groups": a group's size and its first five members' names. Its members' dialog lists them a page at a
      time, to find by a text, each to take out at once; others are put in by "Add".
  - "Navigation": where the installed apps are in the top bar (see "The shell's bars"): a table with a group
    per menu, the apps directly in the bar first. An app is moved by its row's handle, also into another menu,
    or placed by the names of its menu and folder (a new name makes the menu); a menu is renamed and moved
    earlier or later by its group's actions, and made by "New menu" with the apps chosen for it. A menu is there
    while it has an app. A row also says who the app's entry is shown to (its access). Every change is saved at
    once.
- Three roles:
  - An operator (the table `operators`) runs the instance, and may always create tenants. The first one is made by
    SQL: `insert into operators select id from auth.users where email = '…'`.
    - No page of the catalog, and nothing to register by hand: the shell registers the apps it ships with itself
      (`shellApps` of `apps.ts`: the folders of `apps/`, which are the apps' ids). At an operator's start
      (`registerShellApps()`, called by `shell.ts`), each of them that the catalog lacks is registered from its
      module, so with its manifest as it is and its URL as the shell is served (the source or the built file).
      An app that fails is left out, with a warning. A fresh instance has its apps after its operator's first
      sign-in. It runs beside the start, which it does not hold up; with a new app the tenant's apps are read again
      (with fixed apps it is installed everywhere).
    - No way to register any other app, or to take one out of the catalog, in the shell: `catalog.register()` is
      the port's only way to write, and the tests use it for their made-up app.
  - A tenant's `admin` installs and uninstalls its apps, and adds members (by the email address of an account), sets
    their roles and removes them; not their own membership, so a tenant keeps an administrator.
    - A member leaves a tenant themselves ("Personal settings", "Workspaces"; `leave_tenant()`), and is a former one
      then. Its only administrator cannot: somebody else is made one first.
    - A removed member is a former one: the row of `memberships` stays, with `removed_at`. For the rules such a
      member is none (`is_member()`, `is_admin()`), so they reach nothing of the tenant; what they wrote keeps its
      author. The page lists them after the members, to add again, which makes the same row a member's.
  - A tenant's `member` uses its apps.
- Groups: a tenant's administrators make groups of its members (the page "Groups": `groups`, `group_members`), to
  say who an installed app is for.
  - An installed app is for every member, or restricted (`tenant_apps.restricted`) to chosen groups
    (`tenant_app_groups`; the page "Apps", "Access"; written only by `set_app_access()`). The administrators
    always may use it, so nobody locks a tenant out of an app.
  - A flag, not "no groups means everyone": an app whose last group is deleted stays closed ("Administrators
    only").
  - `private.may_use_app(tenant, app)` is the one rule: a member sees only the installed apps they may use (so
    the shell offers no other), and the apps' tables and file contents ask it.
  - A former member is in no group; added again, they start without any.
  - Access is per app: an app that needs another one reads nothing of it for a user the other app is closed to.
  - No groups in groups, and no rights inside an app by the shell: an app reads the groups for its own.
- How an instance is run (`InstanceSettings` of `tenants.ts`; the one row of the table `instance_settings`, written
  by an operator in SQL; `tenants.instance()`): two settings, independent of each other.
  - `workspaces`: `many` (the default), or `one`: the instance is one organization.
    - It has a single tenant: `create_tenant()` refuses a second one, and only an operator creates the first. An
      instance with several tenants cannot be set to `one`.
    - `/` is the tenant. Not there: the list of the workspaces (it shows only to a user without the tenant: an
      operator creates it there, anybody else reads whom to ask), "Workspaces" in the user's menu and in the
      personal settings (so nobody leaves the tenant by themselves; an administrator removes a member), the default
      workspace of "Start".
    - The URL keeps the tenant's segment (`/acme/notes`): one routing for both.
  - `apps`: `catalog` (the default), or `bundle`: a product's fixed apps.
    - Every registered app is installed in every tenant: the database installs them after a new app, a new tenant
      and when the setting becomes `bundle` (`private.install_fixed_apps()`). The installations stay rows
      (`tenant_apps`), so who an app is for and every rule of an app's table work as with a catalog.
    - `install_app()` and `uninstall_app()` refuse. Not on the administration's "Apps": the tabs, "Install" and
      "Uninstall": it lists the apps with who each is for.
  - In memory: the page's address says it (`?workspaces=one`, `?apps=bundle`), and the tab keeps it
    (`sessionStorage`), so a reload stays in it. With `one` the made-up instance has only `acme`.
- Who creates a tenant: an operator, and with `many` and the instance's setting `self_service` (on by default) every
  signed-in user. Who creates it is its first administrator (`create_tenant()`).
  - "Create workspace" (the list of the workspaces) is a form dialog of what a tenant has, on two tabs ("General",
    "Language and region"; a missing value shows its tab): its name, its address
    (the slug: made of the name until the user writes their own, and never changed later), the top bar's texts,
    "Keep apps open", and its members' language, formats and time zone. `create_tenant()` takes all of them, so a
    tenant is made in one step; a refused one (a taken address) keeps the dialog, with the reason.

## The shell's bars

- What is the user's own is in the user's menu: "Personal settings", "Workspaces" and "Sign out".
- "Administration" (a gear in the top bar, the cockpit's action, without a menu): the tenant's administration,
  only for its administrators; nobody else has the gear.
- The apps in the top bar, in two layers:
  - The tenant's structure, its administrators' (`tenants.navigation`, the page "Navigation"): per app the
    bar's menu it is in (the cockpit's group; none: directly in the bar) and its folder there, in the bar's
    order. The same for every member; an app a member may not use is not in theirs.
    - Read leniently (`placementsOf()`): an app that was not placed (a newly installed one) comes last,
      directly in the bar; an entry of an app that is not installed counts for nothing.
  - A user's pins, per tenant (`navigation_pins`): a pin button at each app's item in the bar's menus and in
    the navigation of a narrow window (the item's `action`). Entries of their own at the bar's start, in the
    order they were pinned. A pinned app stays in its menu too (a second item, its id with `menu:` before it),
    so the menus are the same for everybody.
    - Only an app in a menu is pinned: one directly in the bar is there already, has no pin button, and a pin
      it had in a menu counts for nothing.
    - No list of the pins elsewhere: a tenant may have many apps.
  - No structure of a user's own, and no hiding of apps.
- The search: a box in the top bar (in a narrow window an icon), or Ctrl+K (⌘K), opens picoui's quick search. The
  quick search is in the bar too (the cockpit's slot `end`), so its dialog is dark like the bar; in a narrow window,
  where that slot is in the closed drawer, in the cockpit's content. It
  finds the tenant's apps, the shell's pages the user may open (the profile, the personal settings, the
  administration) and the user's other tenants; not what the apps have in them.
- A tenant's start page, the "Dashboard" (`home-page.ts`, in the cockpit's slot `start-page`, in place of its
  own cards; the cockpit's "Home" reads "Dashboard", with an icon of four tiles: its `start-label` and
  `start-icon`): one page, without views of its own.
  - Its head: the tenant's name and the day (in a tenant without apps a greeting, with the day and the name), and
    what the apps offer to start (see "An app's actions"): the first three as buttons, the rest in a menu "More".
  - A row of four numbers, the shell's own, the same in every tenant whatever its apps; not in a tenant without
    apps.
    - "Notifications": what was addressed to the user there and is not read; it opens the latest ones in a drawer,
      each leading to its app and read then. "Activity": the tenant's events of the last 24 hours; it opens the
      activity's drawer. Both counted by the backend (`events.numbers()`).
    - "Apps": the apps the user has there. "Members": the tenant's members, with the numbers of its
      administrators and groups. For an
      administrator each leads to its page of the administration; for a member they are only to read.
    - A tile has a soft tint of the accent and its icon again, large and faint, in its corner.
  - The apps' cards in two columns, and beside them the activity: the tenant's latest events (see "The
    events"), the newest first, six of them; "Show all activity" opens the latest 50 in a drawer.
  - It looks right with nothing set up: the order is the navigation's (an app's cards by their `priority`); a
    card whose list is empty is left out; a wide card is on top, the small ones fill three rows, the rest is
    behind "Show N more cards"; a last small card alone in its row is as wide as the row.
  - "Customize" (the head's last button, with any card): a drawer of every card of the user's apps, each with a
    handle to move it (dragged, or Alt and an arrow; announced) and a switch to show it; "Reset" goes back to
    the dashboard's own. Shown at once and kept at once.
    - A user's own, per tenant (`dashboard_layouts`; the port `dashboard`: `layout()`, `saveLayout()`): the cards
      in the user's order and the hidden ones, a card named by its app's id, `/` and its own.
    - Read leniently: a card that is not listed (a new app's) comes after the listed ones, shown; an entry of a
      card that is gone counts for nothing. Nothing chosen: the dashboard's own order.
    - In the user's order every card is at its place, also a wide one (a small card alone before it takes its
      row); the rows the page holds, the empty lists left out and "Show N more cards" stay.
  - Without any card to show (the apps have none, or the user hid them all): the four numbers take the cards'
    place, two by two, beside the activity.
  - A tenant without apps: a status view in the cards' place, for an administrator with a catalog the way to
    the administration's apps ("Add apps").
  - While it is shown, an event of any app brings the activity and the cards up to date.
  - Narrow (its own width, container queries): the activity below the cards, then one column.
  - Its ground is gray (the theme's background, darkened), the cards on it have the theme's background and no
    frame.
- The bell (a cockpit's action before "Settings", only in a tenant): the latest 8 events addressed to the user
  there, each with its app and how long ago, "New" while unread; choosing one marks it as read and opens its
  app. A dot on the bell while something is unread, "Mark all as read". A new one shows at once (Realtime).
- Opened apps stay open, or one shows at a time: a setting.
  - The tenant's, its administrators' (`tenants.keep_apps_open`, on by default; "Keep apps open" on the
    administration's "Overview"), and a user's own (`user_settings.keep_apps_open`: `workspace`, as the tenant
    says, `on` or `off`; "Personal settings", "Start"), which comes first.
  - On: an app or a page of the shell's that the user opened stays in the page, hidden (`hidden`: its scroll
    positions stay) while another one shows, and is as it was left when the user comes back; the taskbar lists
    them. Its entry in the bar and its task lead to where the user was in it last. Closing its task removes
    it. Another tenant drops all of them.
  - Off: only the shown one is there, and it starts anew each time. No taskbar and no Close button (an app's
    `host.close` is left out).
  - A hidden app still runs: it must not act as if the user looked at it. Chat marks nothing as read then, and
    reads what came meanwhile when it shows again; an app does not take a width of zero for a narrow place.
  - An app's view (`<desk-app-view>`) starts anew only for another app, not when the shell loads its list of
    apps again.
- The change from one app or page to the next: the one before stays until the next app's element is there (its
  view's `desk-ready`), so no empty page shows; then a short cross-fade of the content alone (the browser's view
  transition; none with reduced motion): the bars change at once. The cockpit's current entry follows what shows.
  - The rail (or column) of an app's frame does not fade either: the next one's is there at once. The shell passes
    the frame's part `side` up to the page as `desk-rail` (`exportparts` on every host between them, set when
    the content is shown), and `app-desk.css` names it for the transition: a name counts only from the page's own
    styles. No app does anything for it.
- The taskbar (the cockpit's `open`), where opened apps stay open: the apps the user went to in the current
  tenant, in that order, and the shell's pages there, "Administration" and "Personal settings" (the cockpit's
  `pages`: no items of its navigation). Closing the shown one shows the one opened last, else the start page.
  Kept only while the page lives, and anew per tenant.
- A sidebar (the tree or the list beside an app's or a page's content: Notes' categories, Files' folders, Chat's
  list, the entries of the personal settings and the administration) has a soft tint of the accent towards its
  bottom end corner, like the dashboard's tiles: one rule of `app-desk.css`, for the page's part `desk-sidebar`.
  - An app or a page names its sidebar by that part (an element of picoui's by `exportparts`: Chat's
    `list: desk-sidebar`), and makes it as high as its place. The hosts between it and the page pass the part on:
    the shell sets `exportparts` on an app's element and on its own pages.
  - The line at a sidebar's end follows the tint (the dividers' color on top, towards the accent at the bottom): the
    sidebar's own border, or the line beside it, named by the part `desk-sidebar-line` (a split panel's `divider`,
    by `exportparts`), which keeps its own look while the user moves it.
  - The organizer's sidebars are named by its wrapper (an observer of its content): the demo knows nothing of
    App Desk. On a page whose first pane is a list with its detail (the accounts), that list is the sidebar.
- The scrollbars: a quiet thumb (a tint of the text color where it is) without a track, everywhere: one line,
  `scrollbar-color` on the page's root in `app-desk.css`, which is inherited into every shadow root. Nothing more:
  a scrollbar's width is each scroll area's own.
- Nothing bounces at its ends (Firefox, Safari): `overscroll-behavior: none` on the page's root, as on every
  scroll area.
- Close (the app frame's `closable`, the last button of its breadcrumb's line): what the task's close button
  does, for the shown app or page of the shell. Only where there is a task to close: in a tenant where opened
  apps stay open, so not in the personal settings outside one. The list of the workspaces has a Close of
  its own: back into the tenant the user came from. An app gets it as `host.close`, left out where it
  cannot be closed, and shows the button only with it.
- Back and Forward (the app frame's, at the end of its breadcrumb's line):
  - The administration and the personal settings: steps in the browser's history, each only while there is one.
  - Notes and Files: steps in the browser's history too, as their places are URLs (see "The apps", the route).

## The users

"User" is three things, each with its place:

- The account to sign in with: `auth.users`, Supabase Auth's, which the API does not show. The shell has no user
  table of its own.
- What the shell and the apps show of an account: its profile, the shell's table `profiles` (`name`, `picture`), a
  row per account, made with it by a trigger. Read by the account itself and by the members of its tenants (also
  of a tenant it is a former member of), written only by itself ("Personal settings": "Profile").
  - The picture: a file of the public bucket `avatars` of Supabase Storage, named `<user id>/<random id>` (an
    image of at most 2 MB), its URL in `picture`. Only the account writes and deletes in its folder; who has the
    URL sees the picture. A new picture removes the one before.
  - Shown where people are listed (the members, the profile's page; in apps, an author or an assignee), by
    picoui's avatar (`<ui-avatar>`), like every picture or initials of a person or a workspace here. Not in
    the top bar and its menu, which have the name's initials: the user knows who they are, and the bar's look
    does not depend on what was uploaded.
- A person of the business (an employee, a contact, a customer): a table of the app that owns that domain, with an
  optional `user_id`: such a person exists with or without an account, and outlives it. Other apps that need it
  depend on that app.

An app's table says who did or owns something (an author, an assignee) by a reference to the membership (`tenant_id`,
the user's id), so nobody outside the tenant, and a second one to `profiles`, by which the API gives the name
(`author:profiles (name)`). Both `on delete set null`: only a deleted account leaves such a row without its user,
a removed member does not. No copied names.

## The user's settings

- A user's own, the same in every tenant and on every device: the table `user_settings` (a row per user, which only
  that user reads and writes; none: the defaults).
- Nothing changes without the user's say: what is chosen in a form (the name, "Look", "Language and region",
  "Start") is a draft, also for the page's look. "Save" (primary, below the form) applies and keeps it, with a
  toast; "Discard" puts the form back; both are off while the form shows what is saved.
  - Another page of the settings and the frame's Close ask first while there is a draft ("Discard your changes?").
    A step in the browser's history, and another app while the settings stay open, keep the draft.
  - At once, as they are actions and no fields: the picture, the default workspace, leaving a workspace.
- "Personal settings" of the user's menu: a frame of its own (picoui's app frame, `nav="rail"`), like
  pico:apps' Settings.
  - A rail of subjects, each a module of the frame; beside it the chosen subject's entries (picoui's nav tree) and
    the chosen entry's page: a page header with a line of explanation, then a form with the labels aside.
  - Account: Profile (the picture and the name of the profile; the account's email address, only to read),
    Password, Devices, Workspaces. Appearance: Look (the color scheme, the theme, the accent, the text size),
    Language and region, Start (where the shell opens, and whether opened apps stay open).
  - Password: the current one, checked by a sign-in with it, then the new one twice (at least 8 characters). The
    form validates itself (`novalidate`): a field's `error` would block the next native submit.
  - Devices: "Sign out everywhere else" ends the account's other sessions (Supabase's `signOut`, scope `others`);
    another device notices when its token is next refreshed. No list of the sessions.
  - Workspaces: the user's tenants with their role; one may be the default (`default_tenant`), and each is left
    there (see "The tenants").
  - Its URLs: `/desk/settings/<subject>/<entry>`, in a tenant after it (`/acme/desk/settings/…`, which keeps the
    tenant's navigation); `/desk/settings` is the first subject, a subject alone its first entry.
  - Narrower than `45em` the tree or the page, one at a time: a subject alone is its tree, and the breadcrumb leads
    back to it.
  - No search, and no subject of the apps' own settings yet.
- `language` (`workspace`, or `en`, `de`: the two picoui has): picoui's own texts, by an adapter on the page's
  `<ui-app-root>`, so in every app. The shell's and the apps' own texts stay English.
- `region` (`workspace`, `language`: the language's own, or `en-US`, `en-GB`, `de-DE`, `de-AT`, `de-CH`): the
  locale of the formats (dates, numbers), the adapter's. `time_zone` (an IANA name; `''`: as the workspace says;
  `browser`: the device's).
- The three follow the shown tenant where the user chose none of their own (`workspace`, the default; "As the
  workspace says"): the tenant's `language` (`en`, `de`), `region` (`language`, or a locale) and `time_zone` (`''`:
  each member's device's), its administrators' (see "The tenants"). The user's own choice comes first. Outside a
  tenant (the list of the workspaces): English, its formats, the device's time zone. The shell tells the settings
  the shown tenant (`applyWorkspace()`), so they change with it.
- `text_size` (`small`, `normal`, `large`): every font size of the theme times `0.9`, `1` or `1.15` (a `calc()`
  around the theme's value), so every element scales.
- `start` (where the shell opens at `/`): `workspaces` (the list; with only one tenant, that one), `default` (the
  default tenant), `last` (the place the user was last in a tenant, `last_path`, saved with each navigation there;
  not the settings).
- `color_scheme` (`system`, `light`, `dark`): `data-scheme` on `<html>`. `theme` (`default`, `fluent`, `mantine`):
  picoui's ready themes, on the app root.
- `accent` (one of ten colors; `indigo` for a user who chose none, also the column's default): `data-accent` on
  `<html>`, for which `app-desk.css` sets the design language's `--ui-color-accent`; every theme gets the default
  theme's accent keys, which read that token, so no theme has an accent of its own here.
- A copy in `localStorage` (`app-desk-settings`) is applied before the first render, so the sign-in has them and
  nothing flashes; the database's row replaces it after the sign-in.
- An app gets them as `host.language` (the texts', `de`), `host.locale` (the formats' locale, `de-CH`) and
  `host.timeZone`, for its own texts and formats.

## The apps

- An app is a module at a URL that exports `manifest` (`AppManifest`: `id`, `name`, `description?`, `icon?`,
  `dependencies?`, `fileHandlers?`) and
  `element`, a custom element class, not registered. Any framework or none; no build of the shell.
- An app's own administration: the module's export `admin`, a second custom element class, with the same `host`.
  Shown to the tenant's administrators as the app's entry of the administration's subject "App settings", as its
  page; what it
  configures and where it keeps it is the app's (a table of its own). Whether a module has one is kept with the
  app's row (`apps.admin`, read when it is registered), so the shell loads no module to know.
- An app's cards on a tenant's start page: the module's export `cards` (`DashboardCard`: `id`, `title`, `size?`,
  `priority?`, `load(host)`). In the module, so an uninstalled app's cards are gone with it.
  - The shell owns the frame (the app's icon, the title, the way to the app, "Loading…", an error's message), the
    grid and the order (see the start page). `size`: `small`, or `wide` (two cards' width where there is room).
  - `load(host)` gives the content (`DashboardContent`), asked whenever the start page is shown; the content of
    the time before stays until then. Its host is the app's, without `close`.
  - Data of a kind, which the shell renders, so the cards of all apps look alike: `meters` (picoui's meter),
    `list` (a label, a detail, a time; `empty`: its text without entries), `numbers`.
  - `element`: an element of the app's, for what no kind covers; it is in the shell's shadow tree, so it brings
    its styles.
  - The shell loads the module of every app the user may use to know its cards: the start page loads them all.
- An app's actions: the module's export `actions` (`AppAction`: `id`, `label`, `icon?`, `path`, `priority?`): what
  a user starts in the app from outside it, each a path of the app, which the app follows like any other ("New
  note": `new`; "Upload files": `workspace`, the place to upload at: an action opens no dialog). On the start
  page's head, and in the quick search under "Actions".
  - The shell loads them with the apps' modules, only where they show: on the start page and when the search opens.
  - Notes: "Recent notes", "All notes" (its numbers); the action "New note". Files: "Recent files", "Storage" (the
    sizes by kind of file, of the workspace's own storage); the action "Upload files". Chat: "Unread messages", the
    user's channels with unread messages. The organizer: "Today" (wide), the user's events of the day. The world
    clock: "World clock", the user's cities with their times.
- Two levels:
  - Registered in the instance, by the shell at an operator's start (`registerShellApps()`): it loads the module from its URL and keeps
    its manifest and the URL as a row of the table `apps`. An app's own tables come by a migration, applied by who
    runs the instance, not at run time.
  - Installed for a tenant, by its administrators (the page "Apps"): a row of `tenant_apps`.
- Dependencies: an app names the apps it needs (`dependencies`, their ids; no versions), kept in `app_dependencies`.
  - Registered only after what it needs, so no app needs itself by a detour.
  - Installing an app installs what it needs too, also what those need (the page asks first, naming them).
  - Uninstalling an app that an installed one needs is refused, naming those: only the app the administrator named
    loses its data. An app that came along stays when the one that needed it goes.
  - The database does it: `register_app()`, `install_app()` and `uninstall_app()` are the only ways to write `apps`
    and `tenant_apps`.
  - An app reads the tables of an app it needs directly; the row-level rules apply.
- File handlers: how an app opens the files of another one (an editor for the documents of Files), without
  either knowing the other.
  - An app names the kinds of files it opens (`fileHandlers` of its manifest: `{ extensions, label }`, the ends
    of the names without the dot, and what opening is called: "Edit in Office"). Kept with the app's row
    (`apps.file_handlers`, read when it is registered), so the shell loads no module to know.
  - An app with files asks `host.fileHandlers()`: the tenant's installed apps the user may use that open files
    (`FileOpener`: `app`, `label`, `icon`, `opens(name)`, `open(fileId)`), and offers each for the files it opens.
  - `open(fileId)` shows the other app at its route `file/<the file's id>` (`/acme/office/file/<id>`): the
    one place a handler has to know. The id is the one of the app that has the file; the handler reads the file
    through that app, which it names among its `dependencies`.
  - Files: a row's action per handler, after "Open", for a file of the workspace's own storage (a mount's
    files have no ids). Read when a folder is opened: a handler installed meanwhile shows with the next one.
- An app's tables are in the schema `public`, their names with the app's id as the prefix (`notes_notes`): one request
  of Supabase's client reaches one schema, so a table there is joined with the shell's by its foreign keys alone. A
  schema per app is a matter of phase 2, when the apps no longer use the client directly.
- An app's table has `tenant_id` and `app_id` (fixed to the app's id), and its row-level rules ask
  `private.may_use_app(tenant_id, app_id)`, not the membership alone: a tenant may restrict the app to groups.
- An app's table has `tenant_id` and refers to its row of `tenant_apps` (`tenant_id`, `app_id`) with `on delete
  cascade`: uninstalling deletes the tenant's data of the app, and a tenant without the app has none. The shell knows
  no app's tables.
- The shell registers an app's element as `desk-app-<id>`, sets its `host` (`AppHost`: `backend`, what the app runs
  on (see "The backend"), `user` (`id`, `name`, `email`, `picture`), `tenant`, `groups` (the user's in the tenant),
  `language`, `locale`, `timeZone`, `files`, `events`, `route`, `fileHandlers` and `close`) and connects it, one app at a time.
- The route (`host.route`, `AppRoute`; the shell's `routes.ts`): where the user is in an app is a part of the
  page's URL, after the tenant's and the app's (`/acme/notes/category/4f2a`), so a link, a reload and the
  browser's Back lead there again.
  - `path` (the app's part, `''` at its start; as the URL has it, so an app encodes what is no plain id),
    `navigate(path, { replace? })` (a new entry of the history, or in the current one's place), `onChange(listener)`
    (after each change, also the app's own).
  - The shell reads none of it: what a path means is the app's, and so is its "Not found" for one that names
    nothing (a status view in the app's frame, until the user goes elsewhere).
  - How an app uses it: its place is its state, as before. `willUpdate` writes the state's path to the route, and
    a change of the route sets the state: nothing that changes the place knows of paths. A path is checked once
    the app's data is there.
  - An app that stays open beside the shown one keeps its path, and its entry and its task lead back to it. What
    it does meanwhile does not change the page's URL: the route remembers it, and the URL follows when the app
    shows again.
  - A place the app chooses itself (Chat's conversation at its start) replaces the entry: Back does not lead into
    it again.
  - An app's administration has a route below its page; a card's `navigate()` opens its app at that place.
  - Notes: `category/<id>`, `note/<id>`, `recent`, `favorites`, `trash`, the last three with an open note's id
    after them. Files: `workspace`, `folder/<id>`, `mount/<mount's id>/<path>`, `recent`, `favorites`, `trash`.
    Chat: `channel/<id>`, `channel/<id>/thread/<message's id>` (only a thread whose first message is among the
    loaded ones), `threads`, `channels`, `people`, `search/<what was typed>`. The world clock has no places. The organizer keeps its own
    in the URL's hash.
- An app's element is sized by the shell (a block as high as the content): an app lays out a box inside its host, as
  the shell's rule for the element comes before the app's own for `:host`.
- File contents are the shell's, for every app (`host.files`: `upload(key, content)`, `download(key)`,
  `remove(keys)`), so an app has no bucket, no access rules and no code for its uninstalling.
  - One private bucket of Supabase Storage, `apps`; an object's name is `<tenant id>/<app id>/<key>`. The shell
    makes the name, the app only names the key (letters, digits, `.`, `-`, `_`; no folders), e.g. the id of its row
    that describes the file.
  - The rules, once (`private.may_use_app_file()`): who may use the app in the tenant.
  - Uninstalling: after `uninstall_app()` the shell removes the app's objects (the Supabase adapter's
    `emptyAppFiles`), as the user who uninstalled; the rules let a tenant's administrator read and delete what an
    uninstalled app left. Not the database: Supabase refuses to delete objects by SQL.
  - An app removed from the catalog leaves its tenants' file contents in the bucket: the operator is no member of
    those tenants.
- The events (`host.events`, `events.ts`): how apps tell each other, the dashboard and the users what happened.
  One log in the database, the table `events`, is the bus: nothing only in the page, so another user, another
  tab and an app opened later have it too.
  - `publish(type, { text, data?, to? })`: a row with the tenant, the app, the app's name for what happened
    (`note-changed`), a sentence without its subject (`changed the note "Launch plan"`; the actor is the
    user), the app's own `data`, and who it is addressed to (`event_recipients`: their bell; never the user
    themselves, and only members of the tenant).
  - `subscribe(pattern, listener)`: the events of a name while the app is shown, also other users':
    `notes.note-changed`, `notes.*` or `*`. Live by Supabase Realtime (the database pushes new rows to the
    browser); the publisher's own tab has its event at once, without it.
  - Read by who may use the publishing app (`private.may_use_app`), so an event tells nobody of an app that is
    closed to them. Never changed; gone with the app when it is uninstalled.
  - An app that publishes does not wait for it and does not fail with it: a failed event is logged.
  - Notes: `note-created`, `note-changed` and `note-deleted`, the last two addressed to the notes' authors.
    Files: `file-uploaded` (the workspace's own storage).
  - No path into the app with an event: the bell opens the app.
- The apps (each `shellApps` names, registered by the shell):
  - `/apps/notes/index.ts` (`apps/notes/`): Notes, in Lit on picoui's elements: a tenant's notes, shared by its
    members. The development server serves its source; it has no build of its own yet. Picoui's app frame with
    the views "Notes", "Recent", "Favorites" and "Trash", each its notes as a data table (the title, the first line, the
    author or the category, the date; search, sorting, a row's actions as icons, several rows at once). A click
    on a title or a double click on a row opens the note in the table's place, over the whole width: the
    breadcrumb ends with its title, and Back leads to the table again; so does the editor's "Cancel", which drops
    what was not saved. Its places (a view, a
    category, an open note) are in its route.
    - "Notes": the categories as a tree, which stays beside an open note, the chosen category's notes beside
      it; the breadcrumb is the category's path. The tree's top, "All categories", has the notes without a category.
    - A node of that tree shows the number of its own notes (not its subcategories', not the trash's), none without
      any; not in the trees of the dialogs.
    - The tree and what is beside it are the panes of picoui's split panel: the user drags the line between
      them, and the tree's width is kept on the device (`localStorage`). Files' folders likewise.
    - A view's content (its header, its table, an open note) is one element for the app's life, in the split
      panel's second pane or, in a view without a tree, alone: Lit would make it anew with each change between
      the two.
    - Where the page is too narrow for the tree (a phone), the header has a button "Categories", which opens
      the tree in a drawer; a choice there shows the category and closes it. The button is only its icon then.
    - On a phone (the table's cards) a note is an entry of a list: the columns name their places in a card (`card`:
      the title, the first line as the text, the author or the category and the date as the details), the row's
      actions are behind one ⋯.
    - A note's text is formatted: `pico-tiptap`'s rich text editor (`<ui-rich-text-editor>`), its value HTML in
      `notes_notes.text`. The editor fills the note's height; a note in the trash is the same editor, read only,
      so no HTML of a note is put into the page as it is.
      - Where a text is listed or searched, it is the text without its markup (`plainOf()`: a line per paragraph,
        made when the notes are loaded): the table's first line and its search.
      - App Desk depends on `pico-tiptap` and Tiptap's packages for it.
    - An open note's buttons: "Save" primary, "Cancel" outlined, then what is done with the note ("Favorite",
      "Move", "Delete") as subtle buttons, each with its icon, close together (`1px` between them): one group.
    - A note's context menu has "Move" and "Delete" (the trash's "Restore" and "Delete for good") once: the action
      on the chosen notes, which is the clicked note alone or all of them; the row's own of the same name is not
      in that menu (`contextMenu: false`).
    - "New note" is a general action of the table of "Notes", its primary button: it adds a row there. The
      toolbar's other actions (those on the chosen notes) are outlined, the secondary button, with no separator
      between them.
      "New category" adds a node, so it is the tree's: a small subtle button in the tree's header, and in the
      header of the drawer of the narrow page; the page header has neither.
    - Categories nest to any depth (`notes_categories`, `parent`); a note has one or none
      (`notes_notes.category`). New, rename, move (not into itself) and delete; a note is moved to another one.
    - A tree node's context menu (the tree view's `menu`): "New note" and "New category" in that category, which
      is shown then; for a category also "Rename", "Move" and "Delete".
    - Deleting a category moves its notes (also those in the trash) and its categories up to its parent, then
      removes it: the app's adapter does it, the database only lets go of what refers to it (`on delete set null`).
    - The trash: deleting sets `deleted_at`, at once, with "Undo" in a toast; "Restore", "Delete for good" and
      "Empty trash" there.
    - The favorites are each user's own (`notes_favorites`). "Recent": the 50 notes changed last.
    - All of a tenant's notes are loaded at once and the views choose from them: a tenant has few.
    - Its port: `NotesPort` (`ports.ts`: everything of the tenant at once, a method per change, and what its cards
      show); deleting a category with what moves up is one use case. In memory a tenant starts with a few
      categories and notes, shared by whoever is signed in.
  - `/apps/organizer/index.ts` (`apps/organizer/`): the organizer of picoui's demo apps
    (`../picoui-demo-apps/src/main/organizer/`, a React app): mail, an address book, calendars and tasks. Its mail
    is real (IMAP and SMTP), its address books, calendars and tasks are kept in the database. Its routes are in
    the URL's hash (`/acme/organizer#organizer/calendar`), the demo's own way.
    - Only a wrapper: its element extends the demo's, and gives it its sources and `host.close`. It needs that
      package beside this one.
    - Its ports are the demo's own (`MailSource`, `AccountSource`, `ContactSource`, `CalendarSource`, together
      `OrganizerSources`); `ports.ts` gives them for a host (`sourcesOf(host)`), and the element starts the demo
      once they are there.
      - `infra/supabase/`: a file per subject (`mail.ts`, `contacts.ts`, `calendar.ts`; `rows.ts`: what the
        last two share), which get the client, the tenant and the time zone (`place.ts`), not the host.
      - `infra/in-memory.ts`: the demo's sample sources (made-up mail, accounts, contacts, events and tasks), a
        set per tenant and user, the same for the app and its card. What follows here is of Supabase's.
    - The address books with their contacts and the calendars with their events and tasks are each user's own,
      per tenant (`organizer_address_books`, `organizer_contacts`, `organizer_calendars`, `organizer_events`,
      `organizer_tasks`), which nobody else reads: no sharing, no CalDAV or CardDAV, no link to the mail accounts.
      - A contact is gone with its book, an event and a task with their calendar (`on delete cascade`), and each
        is put only into a book or a calendar of the user's own (the row-level rule).
      - A user's books, and calendars, differ by their names (`unique`). The first one of each, "Personal", is
        made when the user has none; asked twice at once, still once.
      - A contact's addresses and numbers are JSON lists of a label and a value. An event's start and end are the
        texts the app's calendar reads (a day, or a time on the clock without a zone), not moments.
      - A task has a priority, a day it is due or none, and how much of it is done in percent (100: done).
      - All of a user's contacts, events and tasks are loaded at once.
    - The demo styles itself through the page, and here it is in the shell's shadow tree: the wrapper adopts its
      stylesheets there, and gives it the theme's values it reads as custom properties (`observeTheme`).
    - The accounts are each user's own, per tenant (`organizer_accounts`: the name, the sender, the signature, the
      IMAP and the SMTP server), which nobody else reads; one is the default.
    - The passwords are in `organizer_account_secrets`, which no user reads; written only by
      `organizer_set_account_passwords()`, where none given keeps the one there is. Plain text in the table.
    - The gateway (`supabase/functions/organizer-mail/`, an Edge Function, on `imapflow`, `nodemailer` and
      `postal-mime`, its `npm:` imports): the browser never speaks to a mail server. One request per operation
      (`folders`, `messages`, `message`, `attachment`, `flags`, `move`, `delete`, `createFolder`, `renameFolder`,
      `deleteFolder`, `send`, `test`, `discover`). It asks the database with the user's token for the account
      (the row-level rule), and only then reads its passwords with the service's key.
      - A connection per request: nothing is kept open, so no push. The app asks the folders and the messages
        again every minute.
      - `send` builds the message once, of its markup and its text (both forms in one message; without markup
        only the text), sends it and puts the same bytes into the account's "Sent" folder (made
        when there is none); an answered message is marked so.
      - A folder's kind (inbox, sent, trash, …) is the server's (SPECIAL-USE), else guessed by its name.
      - `test` is also of an account that is not saved yet, with the passwords it carries.
      - `discover`: the servers of an address's provider, from Thunderbird's list
        (`autoconfig.thunderbird.net`); only the address's domain is sent there.
      - `ORGANIZER_MAIL_CA` (the function's environment): a further certificate authority (PEM), for a server
        with a private certificate.
    - Nothing of the mail is stored in the database: a folder, a message and a flag are the server's. A message's
      id is its UID with its folder, a folder's its path with its account.
    - Known limits:
      - A password only, no OAuth: Microsoft 365 does not work; Gmail and iCloud with a password made for apps.
      - The hosted Supabase platform lets no function connect to the ports 25 and 587: there only SMTP on 465
        works, so not a provider that has 587 alone (Microsoft, iCloud). A self-hosted instance has no such limit.
      - STARTTLS is written, not tested.
      - The gateway connects to the hosts a user enters: whoever runs the instance trusts its users with the
        server's network.
      - No pictures in a written message, no drafts, no rules, no search across
        folders.
  - `/apps/files/index.ts` (`apps/files/`): Files, in Lit: picoui's app frame with the modules "Files", "Recent",
    "Favorites" and "Trash", each a data table (search, sorting, a filter by kind, a file's details, the row's
    actions as icons, several rows at once). Its places (a module, a folder) are in its route.
    - "Files": a tenant's folders as a tree, the open folder's folders and files in the table, with upload,
      download, rename, move and delete; the frame's breadcrumb is the folder's path.
    - "Upload" adds rows, so it is a general action of the table, its primary button; not above the storages.
      "New folder" adds a node, so it is the tree's: a small subtle button in the tree's header, off above the
      storages; in the table's toolbar only where the tree is not shown (a narrow place).
    - "Upload": picoui's file upload in a drawer of the dialogs. A
      file is stored as soon as it is added; "Apply" keeps the stored files, "Cancel" takes them away again,
      also one the user removed from the list. So until then a stored file is in its folder already, for
      whoever lists it meanwhile. The same in a mount.
    - "Download": one menu for every way, a row's (its icon) and the toolbar's for the chosen rows: the file as
      it is (also a file's double click), or the entries as one archive (`.zip`, `.tar`, `.tar.gz`), a folder
      or a whole storage with all that is in it, an empty folder too; one file also compressed alone (`.gz`).
      In every storage, not in the trash.
      - Built in the browser's memory (`apps/files/archive.ts`: the formats written by hand, compressed by the
        browser's `CompressionStream`; no dependency). A zip holds at most 4 GB and 65535 entries (no Zip64).
      - Named after the one entry, else after the open folder.
    - Its tables: `files_folders` (`parent`) and `files_files` (`folder`); a file's content has the key of its
      row's id, so renaming and moving change only the row.
    - The trash: deleting sets `deleted_at`, at once, with "Undo" in a toast. A folder in the trash takes along
      what is in it. Restoring puts an entry back; one whose folder is gone or in the trash goes to the top.
      "Delete for good" removes the contents of the files first, then the rows.
    - The favorites are each user's own (`files_favorites`, a file or a folder), which nobody else reads.
    - "Recent": the 50 files added last. Recent, the favorites and the trash are of the workspace's own storage
      only: a mount point's files have no rows.
    - Its storages: "Workspace" (the storage above, always there), then the tenant's mount points: storages
      outside it, set by the administrators in the app's administration (`apps/files/admin.ts`, its export
      `admin`). They are the tree's top nodes, with a storage's icon (the folders have an outline folder), and
      the rows of the list above them ("Storages", where the breadcrumb's "Home" leads; a double click opens
      one). The app opens with that list, and the module "Files" leads back to it.
    - The administration's page is a table of the mount points; "New mount point" is its general action, the
      toolbar's primary button with a plus. Several are chosen and taken away at once: "Delete" for the chosen
      rows, outlined in the danger color. A row's actions are icons.
    - A mount point (`files_mounts`: `name`, `kind`, `url`, `username`) is listed as its storage has it, with each
      opening of a folder: no rows of its files, so what another program put there shows. The tree has those of
      its folders that were opened.
    - The gateway (`supabase/functions/files-gateway/`, an Edge Function): the browser never speaks to a
      storage outside the instance. One request per operation (`list`, `download`, `upload`, `mkdir`, `move`,
      `delete`; the Supabase adapter's `askGateway`). It asks the database with the user's token whether the user
      sees the mount (the row-level rule: who may use Files in the tenant), then reads the mount's password with
      the service's key.
    - The password is in `files_mount_secrets`, which no user reads, also no administrator; written only by
      `files_save_mount()`, where none given keeps the one there is. Plain text in the table.
    - Kinds (the mounts port's `ask` chooses the way):
      - `webdav`: through the gateway, as above.
      - `supabase`: a folder of the instance's Supabase Storage, which the browser asks itself, without the
        gateway. One private bucket, `files-mounts`; an object's name is `<tenant id>/<folder>/<path>`, the
        mount's `url` the folder's name. Its rules: who may use Files in the tenant. No address, user or
        password. Two mount points of one folder show the same files.
        - Storage has no folders, only names with `/`: an empty folder is kept by an object
          `.emptyFolderPlaceholder` in it (Supabase's own convention), which the list leaves out; renaming or
          deleting a folder moves or removes every object below it.
        - Storage takes only ASCII letters, digits and a few signs in a name: any other character of a
          file's or folder's name is written as its UTF-8 bytes, each `$` and two hex digits (`ä`: `$C3$A4`).
        - Uninstalling Files leaves these objects in the bucket, like taking a mount point away.
      - A folder of the server's disk is none: an Edge Function reads no disk; it needs a gateway of another
        kind.
    - In a mount: open, download, upload (not over a file of the same name), new folder, rename, delete (for
      good, after a question: no trash there). No move to another folder, and none between the storages.
    - The gateway fetches the address an administrator gave: whoever runs the instance trusts its tenants'
      administrators with the server's network.
    - Its ports (`ports.ts`): `FilesPort`, the workspace's own storage (its folders, files and favorites; a
      file's content through the shell's `host.files`, in both adapters), and `MountsPort`, the mount points
      (`list`, `save`, `remove`, and `ask`, a storage's operations). `mounts.ts` has only their types and the
      places' texts; the gateway's and Supabase Storage's code is the Supabase adapter's.
      - In memory a tenant starts with a few folders and small files, shared by whoever is signed in. No mount
        points there: the list is empty, and the administration's "New mount point" is refused with the reason.
  - `/apps/chat/index.ts` (`apps/chat/`): Chat, in Lit: text messages between a tenant's members. Picoui's app
    frame with a rail (`nav="rail"`) of three views; its places (a view, a conversation, its thread) are in its
    route.
    - "Chats": picoui's list with its detail: the user's conversations in the list, the chosen one's messages
      beside it, what is written below them (Enter sends, Shift+Enter starts a new line). The breadcrumb ends
      with the conversation's name. The user drags the line between the two (the list's `resizable`); the
      list's width is kept on the device (`localStorage`).
    - "Channels": a data table of the channels the user may read (the public ones, and the private ones they are
      in), with "New channel" and a row's actions: open (also a click on its name and a double click), join,
      leave.
    - "People": a data table of the tenant's members, with who has Chat open now; a click on a name, a double
      click or the row's action opens the direct channel with that member.
    - For a tenant of thousands of members: nothing is loaded as a whole but the user's own channels.
      - Both tables are paged, searched and sorted by the database (`chat_find_channels()`,
        `chat_find_members()`), not by the table's `localPage()`.
      - People are a cache, filled by what is shown (`chat_people()`: the authors of the loaded messages, the
        mentioned ones, the direct channels' partners). A member is chosen in an autocomplete field that asks
        the database for the typed text (a new direct message, a channel's members, an `@`).
      - The user's channels come with their number of members and, a direct one, the others in it (`chat_my_channels()`),
        not with their members; a channel's members are listed a page at a time.
    - While something is unread, the rail's "Chats" has an icon with a dot and names the number: the frame's
      modules have no badge.
    - A view keeps its elements while another one shows (Lit's `cache`): a data table's controller serves one
      table element.
    - Three kinds of channels (`chat_channels.kind`): `public` (everybody who may use the app reads it and may
      join; only its members write), `private` (only its members know of it; a member adds others), `direct` (the
      own one of the user and one or several others, at most eight people; one per set of people, found by
      `direct_key`, their ids in order; nobody joins later, leaves or deletes it: for other people, a new one or a
      channel).
    - The list of "Chats": "Channels" and "Direct messages" (the user's own). On top of it, the
      app's main action, a primary button "New message": it asks for one or several members (an autocomplete
      field of the tenant's others; more than seven are refused there) and opens the direct channel with them, also
      one the user has not written yet; the same people again are the same channel. A direct channel of several is
      named by the others ("Priya Nair, Jonas Weber"), with an icon of people in place of the one's picture and
      dot, and its lead says how many they are. After it two subtle
      buttons with only an icon, each with its tooltip: a "+", "New channel" (both ways to something new are there,
      none at the headings), and three lines getting shorter, "Filter conversations", which shows the filter. An
      unread one is marked, with the number of its unread messages. A public channel opened without being
      in it is there too while it is shown ("Not joined"): read, with "Join channel" in place of the field
      to write.
    - Favorites: a conversation of any kind that the user marked (`chat_members.favorite`, the user's own;
      `chat_set_favorite()`), by the star in its header or its menu. The list's first section, "Favorites", only
      while there is one; a favorite is there and not in its own section too.
    - A filter on top of the list (a text field in the list's slot `top`), only on demand: that button shows
      it, with the focus in it, and is pressed meanwhile. It slides open and closed and fades (180 ms; at once
      with reduced motion). The user's conversations whose name has every typed word,
      the sections without a match gone. Enter opens the first one found, and the filter goes; Escape empties
      it, and takes an empty one away; so does the button again. It stays while the focus is elsewhere. Gone, it
      is empty: no filter that is not seen narrows the list. Only what the list has: no request, no people or channels the user is not in, no messages' texts.
    - An entry of the list has its conversation's menu (the list's `menu`: the right click, a ⋯ at its end):
      the favorite, and for a channel "Members", "Rename", "Leave" and "Delete", as its header's ⋯.
    - A conversation's header has an avatar before its name and its lead: a direct one's other member (their
      picture, else their initials; the user in their own space; of several, an icon of people), a channel's the
      icon of its kind. Not on a
      phone, where the header has only its actions.
    - The user's own space: the direct channel with themselves, its one member, for notes and drafts that
      nobody else reads. Always the first of "Direct messages", named by the user with "(you)", and the user's
      row of "People"; its channel is made when it is opened first. Never unread, and no bell.
    - Made only by the database (`chat_create_channel()`, `chat_open_direct()`): a channel comes with its first
      members. Renamed by its members; deleted by who made it and the tenant's administrators. A private channel
      that its last member left is deleted.
    - Its tables: `chat_channels`, `chat_members` (`last_read_at`: what is after it is unread, counted by
      `chat_unread()`, set by `chat_mark_read()`) and `chat_messages`. The rules ask `private.chat_may_read()`
      (a public channel, or one the user is in) on top of `private.may_use_app()`.
    - A message is edited and deleted by its author only. Deleting keeps the row, without its text
      (`deleted_at`): Realtime tells a change of a row to who may read it, a deleted row to nobody.
    - Live, by broadcasts the database sends itself (triggers, `realtime.send()`), on private topics of
      Supabase Realtime, which a rule on `realtime.messages` lets only their readers join: no message is checked
      against every listener's rules, and the browsers send nothing.
      - A topic per channel (`chat:<channel id>`, for who may read it): a new and a changed message, a changed
        channel. The app listens to the user's channels, the shown one first, at most 90 of them (a browser
        may join about 100 topics): a channel beyond them shows its unread messages with the next load.
      - A topic per user (`chat-user:<user id>`): the user was put into a channel or is out of one; the
        channels are loaded again.
      - A topic joined later, or again after a lost connection, loads what it missed.
    - Who has Chat open: the app tells the database every minute (`chat_presence`, `chat_beat()`), and who was
      seen within two minutes counts; read with the people. So only a tenant's members learn it, and nobody
      holds a list of everybody. A dot before a direct channel, a column of "People"; up to a minute late.
    - The messages: the latest 50, earlier ones on request; a line before each day and before the first unread
      one; one author's messages within five minutes under one name; web addresses are links.
    - The channel shown is read while the page is in sight. The app opens with the channel shown last
      (`localStorage`, per tenant), else an unread one. What was typed and not sent is kept per channel while
      the app is shown.
    - Its events: `channel-created` (a public channel), and `direct-message`, addressed to each other one in it: their
      bell, once until they read it, and not while they have Chat open. Its text names nobody: the activity lists
      it for everybody. A channel's messages publish no events.
    - Its card: "Unread messages", the user's channels with unread messages.
    - Threads: a reply belongs to a message of the channel, its thread's first (`chat_messages.parent`), and
      is not among the channel's messages. One level: a reply to a reply belongs to the same first message
      (the database places it).
      - The first message says how many replies it has and when the last one was written
        (`chat_thread_summaries()`), "New" while one is unread; that line, or the message's "Reply in thread",
        opens the thread beside the channel (in a narrow window in its place): the first message, the
        replies, a field of its own. One thread at a time.
      - In every kind of channel; only a channel's members reply.
      - A reply is unread for its channel like any message: no reading state per thread, no following or
        muting.
      - "Threads", the list's first entry, before every section: the threads the user takes part in (they wrote
        the first message or a reply; `chat_my_threads()`), the one answered last first, 30 at a time. A row has
        the channel, the first message's start, the number of replies and the last one's time, "New" while the
        channel has unread messages and the last reply is after what the user read. Choosing one opens its
        channel with the thread beside it, also a thread whose first message is not among the channel's loaded
        ones.
      - A deleted first message stays, without its text, while it has replies.
    - Mentions: a message's text names a member as `<@` their id `>`, shown as their name of now; nothing
      else is stored of it.
      - An `@` typed in a field (the channel's, the thread's) offers who reads the channel, without the
        user, found by the typed text: in a public one the tenant's members (the channel's first), in a private
        one its members, in a direct one nobody.
        The arrows, Enter and Tab choose; the field has the name, sent as the mention.
      - The user's own mention stands out, and so does its message. A channel with an unread one has an
        `@` before its number in the list (`chat_unread_mentions()`).
      - Its event: `mention`, addressed to the mentioned ones: their bell, for each message. Its text names
        neither them nor a private channel: the activity lists it for everybody.
      - Editing a message keeps its mentions; a new one is made only when writing a message.
    - A message's context menu (picoui's context menu around it; the right click, the ContextMenu key):
      "Reply in thread" (among the channel's messages, for a member), "Copy text" (as it reads, the mentions
      by their names), and for its author "Edit" and "Delete". A deleted message and a web address in a
      text keep the browser's own menu.
    - In a narrow place (the list or a conversation, one at a time): the way back is the frame's breadcrumb
      ("Chats"), first out of an open thread, then to the list; the list's own "Back" row is not shown. On a
      phone the headers of a conversation and a thread are one line, without their second one, and a
      conversation's has only its actions: the frame's header names it. The app starts with the list there,
      not with a conversation.
    - On a touch screen (no pointer that hovers) a message's row has no buttons: a tap on it opens its menu,
      a sheet. Not a tap on a link or on its replies' line, and not while text is selected.
    - The search of the messages: a field in the frame's line (its slot `end`, "Search messages…", with a
      magnifier), there in every view; in a narrow app only the magnifier until it has the focus or a text. Enter
      shows what was found, the app's fourth view, `search` (none of the rail; the breadcrumb ends with "Search").
      - What is typed (`search.ts`, no DOM: `parseSearch`): words and `"a phrase"`, which a message has all of,
        anywhere in its text and whatever their case; `from:` (a text the author's name has), `in:` (one of the
        user's conversations: the one of that name, else those whose name has it; several: any of them),
        `on:`, `before:` and `after:` (a day, `2026-12-24`, in the user's time zone; `after:` from the next day
        on). A value with a space is in quotes (`from:"Priya Nair"`). No `-`, `*` or `#`.
      - What the field offers while typing (a list below it, in the top layer; the arrows, Enter and Tab, or a
        click): its modifiers while it is empty, the user's conversations for an `in:`, the tenant's members for
        a `from:`. Enter without a chosen one searches.
      - It finds messages and replies the user may read, not deleted ones, the newest first, 30 at a time ("Show
        more messages"): each with its conversation, its author, its text with what was searched marked, and its
        time. A search that names no word and no modifier, or a conversation the user has none of, says so.
      - A found message leads to its place: its channel, the message marked for a moment; a reply, and a message
        that is not among the channel's loaded ones, in its thread beside the channel. Back leads to what was
        found again; the field keeps what was typed.
      - The database: `chat_search()`, with the user's rights (so the reading rules), the texts found by `ilike`
        over an index of the texts' trigrams (`pg_trgm`). A mention is stored as an id, so a name finds no
        mention of it.
    - Not in it: reactions, mentioning a channel or a group, attachments, typing indicators, removing somebody else
      from a channel.
    - Its port: `ChatPort` (`ports.ts`): the channels, the people, the messages, threads and the search as use cases, and
      what is live as two methods that listen until the function they give is called (`watchChannel`,
      `watchMemberships`). The element keeps one port while it is connected; no topic of Supabase Realtime is
      known outside the Supabase adapter.
      - In memory a tenant starts with five made-up colleagues (the demo's shell tells an app nothing of its
        members, so they are not those of the administration), three channels with messages, a thread, a
        mention and a direct message, some of it unread. The adapter keeps the database's rules (who writes,
        edits, deletes and leaves what) and tells its listeners a moment later, as a server would.
      - Nobody else is signed in there: a made-up colleague (of several in it, one) answers a direct message after a moment, so
        something arrives live.
  - `/apps/world-clock/index.ts` (`apps/world-clock/`): the world clock, in Lit: what time it is elsewhere. Picoui's
    app frame without modules and without a breadcrumb; a grid of tiles, one per city: its time and its day as the
    user's locale writes them (`host.locale`), and how far it is ahead of the user's own time ("+8 h").
    - The grid is as wide as the app, with as many columns as fit (a tile at least `15em`): no widest page.
    - A tile has the look of the dashboard's numbers: a soft tint of the accent towards its corner, and there, large
      and faint, a sun by day or a moon by night (`zones.ts`, `isNight`: before 6 and from 18 o'clock there). Every tile has
      the same shade: the icon alone says day or night.
    - The user's own time zone (`host.timeZone`) is the first tile, "Your time": not stored, not to remove. A
      city of that time zone that the user added is a tile of its own.
    - The cities are each user's own, per tenant (`world_clock_cities`: a time zone each, which nobody else reads),
      in the user's order (`position`; a new city is the last). A city is its time zone's last part (`Asia/Tokyo`:
      "Tokyo"; `zones.ts`).
    - A city's name of the user's own (`label`, at most 40 characters; empty: the time zone's city): the tile's
      pencil button, before the one that removes it, asks for it in a dialog. So a city that has no time zone of
      its own is there too ("Munich" on Berlin's).
    - Several cities may have one time zone (Berlin, Hamburg, Munich): a city is known by its row's id, not by
      its time zone, in the port, the order and the tiles. A tile with such a name says the time zone's city before how
      far it is ahead ("Berlin · Same time as yours"); the dashboard's card has the name. Not "Your time".
      The dialog has a link button "Reset": the time zone's city again.
    - The order is changed by dragging a tile onto another place, or with Alt and an arrow key on the focused tile
      (announced: "Tokyo, place 2 of 3"); shown at once, then kept (`reorder`; the function `world_clock_reorder`
      sets all positions in one statement), put back when that fails. The dashboard's card has the same order.
      - `tile-drag.ts` (`TileDrag`): the tiles stay where they are in the DOM while one is dragged, each moved by a
        transform to the place it would have (they are of one size), so nothing renders meanwhile. A mouse drags
        after a few pixels, a finger after a rest of 350 ms (before that it scrolls); Escape gives a drag up. Not a
        press on a tile's button.
    - A city's tile appears and goes like a dialog: it fades and grows from a bit smaller, 300 ms; at once with
      reduced motion. Not the tiles of the app's start.
    - Nothing in its view is selectable.
    - "Add city" (the frame's `end`): a form dialog with a combo field of the time zones the browser knows
      (`Intl.supportedValuesOf('timeZone')`), also those shown, and below it a field for the city's name of the
      user's own, which may stay empty; a tile's button removes its city, at once.
    - The times follow the clock: a new minute renders.
    - No settings (how the time is written is the user's locale), no administration, no events.
    - Its port: `CitiesPort` (`ports.ts`: `list`, `add`, `remove`, `rename`, `reorder`); in memory a user starts with three cities.
  - `/apps/office/index.ts` (`apps/office/`): Office, in Lit: a document of Files in the editor of the tenant's
    Euro-Office document server (a fork of ONLYOFFICE Docs, with its API). It needs Files and has no documents of
    its own: it is a file handler (see "The apps") for text documents, spreadsheets and presentations ("Edit in
    Office"), so its one place is its route `file/<the file's id>`; at its start it says where documents are
    opened.
    - No app frame: the editor has the app's whole area (the document server's page has its own title and
      bars), so no Close button of the app's; its task closes it.
    - The editor (`editor.ts`, `<desk-office-editor>`: `server`, `config`): it loads the document server's script
      (`/web-apps/apps/api/documents/api.js`, once per server) and lets it put its `<iframe>` in the element's
      place; removed, it ends the editor. Another document is another element.
      - The script looks its placeholder up in the document, which does not reach into a shadow tree: the
        element answers that lookup itself while the editor is made.
      - The colored line on top of the document server's page (6px) is cut off: the frame is moved up by it,
        as no style reaches into another origin's page.
      - Why it could not start (the server is not reached) is its event `office-error`, which the app shows.
    - The document server is the tenant's, set by its administrators (the app's `admin`: its address as the
      browsers reach it, and its JWT secret): `office_settings`, which the app's users read. Also there: whether
      the editor has its own chat between a document's editors (`chat`, off by default: App Desk has Chat). The secret is in
      `office_secrets`, which no user reads; written only by `office_save_settings()`, where none given keeps the
      one there is. Plain text in the table.
    - Its port: `OfficePort` (`ports.ts`: `settings`, `saveSettings`, `open(fileId, look)`, which gives the server,
      the file's name and the editor's signed configuration). On Supabase `open` asks the gateway. In memory
      everything but reading the settings is refused with the reason: a demo has no document server, so Office
      is not among its apps.
    - The gateway (`supabase/functions/office-gateway/`, an Edge Function, without a dependency): between Files'
      storage and the document server, which never gets a key of the instance.
      - `open` (the browser, with the user's token): the row-level rules say whether the user has the file and
        may use Office; then the editor's configuration, signed with the tenant's secret (a JSON Web Token), and
        in it a token of the gateway's own (the tenant, the file, a day long; signed with the service's key).
      - `file` and `callback` (the document server, with that token): the file's content, and the document's
        state. An edited document (all editors left, or a forced save) is fetched from the tenant's document
        server only, whatever host the callback names, and put in the file's place; the file's row gets its size.
      - A document's key is the file's id with the time its content was stored: who opens the same content edits
        together, a saved one starts anew.
      - Served without the check of Supabase's token (`verify_jwt` in `config.jsonc`): the document server has
        none. `open` is checked by the database's rules, the other two by the gateway's token.
      - Its environment, where the addresses inside the server's network differ from the browsers':
        `OFFICE_GATEWAY_URL` (the function as the document servers reach it; else the instance's own address)
        and `OFFICE_INTERNAL_SERVERS` (a JSON object: a document server's address as set, with the one the
        gateway reaches it at).
      - The gateway fetches from the address an administrator gave: whoever runs the instance trusts its
        tenants' administrators with the server's network.
    - The editor follows the user's settings, as far as it has something for them: its language is
      `host.language`, its formats are `host.locale`'s, its theme a light or a dark one by the color scheme the
      app is shown in. The app says them when it opens a document (`OfficeLook`), and the gateway signs them in: a
      setting changed meanwhile counts with the next opening. Not the accent color, the theme and the text size:
      the editor's themes are fixed.
    - Known limits: only files of the workspace's own storage (a mount's have no ids); everybody who has the file
      edits it (no read-only view); Files shows a saved document's new size when its folder is next loaded.

## The files

- `src/main/main.ts`: the entry. `ports.ts`, `backend.ts`, `infra/`: see "The backend". `base.ts`: see "The
  build".
- `app-desk.ts` (`<app-desk>`): the page's root, the sign-in or the shell by who is signed in.
- `sign-in.ts` (`<desk-sign-in>`): picoui's login with the form; it also makes a new account.
- `shell.ts` (`<desk-shell>`): picoui's cockpit, the router, the user's tenants and the current one's apps.
- `apps.ts`: an app's module (`loadAppModule`), what the catalog keeps of it (`appRecordOf`), the types of the
  apps' API.
- `tenants.ts`: the types of the tenants, their members and their groups, and a slug's rule.
- `routes.ts`: the page's path (`openPath`, `onPathChange`) and an app's route below its own (`appRouteOf`).
- `app-view.ts` (`<desk-app-view>`): an app loaded and shown (with `admin`: its administration), or why it could
  not be.
- `navigation.ts`: the apps' places in the top bar: the tenant's structure and the user's pins
  (`placementsOf`, `navigationItems`).
- `home-page.ts` (`<desk-home-page>`): a tenant's start page, the dashboard.
- `admin-page.ts` (`<desk-admin-page>`): a tenant's administration, its frame. `overview-page.ts`
  (`<desk-overview-page>`): its first page.
- `app-files.ts`: an app's file contents for a tenant (`appFilesOf`).
- `events.ts`: the apps' events: an app's side (`appEventsOf`), the live ones of the tenant shown (`onEvent`,
  `onNotification`).
- `profiles.ts`: the type of a user's profile.
- `settings.ts`: the user's settings (their choices, `applySettings`, `loadSettings`, `saveSettings`), and the adapter
  for picoui's texts. `settings-page.ts` (`<desk-settings-page>`): their frame, its subjects and pages;
  `settings-icons.ts`: its icons.
- `workspaces-page.ts` (`<desk-workspaces-page>`): the user's tenants as a picker, in an app frame of only its title
  ("Workspaces") with Back and Forward (steps in the browser's history) and, for a user who came from a tenant
  since the page was loaded, Close, which leads back to where they were there; a narrow centered column: a row
  per tenant, the whole row the button that opens it (a square avatar of its name, its name and address, the
  user's role as a badge), and a last, dashed row "Create workspace".
- The shell's pages, each a table with its actions: the administration's
  `tenant-apps-page.ts`, `navigation-page.ts`, `members-page.ts`, `groups-page.ts`; `page-styles.ts`: what they share.
- `apps/`: the apps that are developed with the shell, a folder each; they import only the shell's types.
- `supabase/migrations/`: the tables, the shell's and each app's.
- `supabase/functions/`: the Edge Functions (Deno; no part of the type check here), a folder each. The local
  stack serves them once it was started with the folder there (`supabase stop`, `supabase start`).
- `supabase/mail-test/`: a mail server to try the organizer's mail with (GreenMail in Docker: IMAP and SMTP in
  one, on the local stack's network, its mail in memory). `start.sh` starts it anew, empty; `python3 seed.py`
  fills it with a few days of mail between its four accounts (`alex`, `anna`, `ben`, `carla`, each
  `<name>@example.test`, the password `secret`).
  - An account's servers in the organizer: `organizer-mail`, IMAP on 3143, SMTP on 3025, no security, the
    user name without the domain.
  - It fails to delete a folder (an error of its own), and has no STARTTLS.
- `supabase/office-test/`: a document server to try Office with (Euro-Office's in Docker, on the local stack's
  network; its image has 4 GB). `start.sh` starts it anew, on `http://localhost:8080`, with the JWT secret the
  script names.
  - In Office's settings: the address `http://localhost:8080` and that secret.
  - `supabase/functions/.env` (not tracked) needs the line
    `OFFICE_INTERNAL_SERVERS={"http://localhost:8080":"http://office-docs"}`: the gateway reaches the server by
    its name in the stack's network.
- `supabase/organizer-demo/`: demo content for the organizer of an account in a workspace of the local instance:
  `./seed.sh <email> <workspace's slug>` (`seed.sql`): address books with contacts, calendars with events around
  today, tasks. It only adds, and does nothing for an account that has contacts, events or tasks there.
