# picoui-demo-apps

Whole React apps on picoui, which picoui's explorer shows as its group "Demo apps": the board manager, the file center,
the organizer and the time tracker, and the board manager again on `app-kit` (`packages/board-manager-next/`, see its
`AGENTS.md`).
Optional: without this package the explorer has no such group, and everything else in it is the same.

- picoui's conventions apply (`../picoui/CONVENTIONS.md`). Except: a route file exports its route on the declaration, as
  TanStack Router documents it (`export const Route = createFileRoute(…)({ … })`), and the board manager's own texts have
  dots in their keys (`home.attention.allGood`).
- `demo-apps.ts`: what picoui's explorer looks for in every folder beside its own (`demoApps`, the type `DemoApp` in picoui's
  `src/explorer/demo-apps.ts`): per app its id, title, description, icon and `load()`, which imports the app when its page is
  opened.
  - picoui's explorer names this package nowhere; this one depends on `picoui` (and `pico-chartjs`) and uses its public entries only.
- The file center is an app of pico:apps too (`packages/pico-apps`): the package's entries `./file-center` (the app, by
  `app-api`) and `./file-center/manifest`. See "The file center".
- The package has no explorer and no server of its own: `npm run dev` in the root shows the apps.
- An app is a custom element around a React root, as high as its container. Its look (the provider's theme, its values as
  the page's custom properties, `--ui-text-color` and so on, the color scheme) is the page's, its language `<html lang>`, its routes are mirrored in the hash after
  its id.
- The router's types (`Register`, in each app's `app/router-types.ts`) are the app's own: the package's check leaves those
  files out (`tsconfig.json`: the routes untyped there), and each app has a `tsconfig.json` that checks it with its own
  router (a step each of `npm run typecheck`). So two apps with routers live in one package.
- `tsconfig.json` has the condition `source`, like picoui's: picoui is read from its source, not from `dist/`.
- `typescript` is the stable one, not picoui's pinned release candidate: `react-i18next` accepts no pre-release.
- No tests, but for the file center in pico:apps (see "The file center's server").

## The kit

The package `app-kit` (`packages/app-kit/`, a workspace of the root) is what the apps will be built on, their business described with
`domain-spec` (`../domain-spec/`, a package of its own beside this one): the decisions are in their `AGENTS.md`. The board manager, the file center, the organizer and the time tracker are on the kit below; board-manager-next is built on it.

What an app needs on top of picoui (`src/main/kit/`, shared by the apps), their own code and no part of picoui:
`AppRoot` (picoui's root with the adapter of the app's i18next, the saved filters' store, the tables' defaults), `AppFrame`
(picoui's app frame on the router: the modules' hrefs, the active module, the crumbs of the routes'
`staticData.crumb`, Back and Forward), `useFrameNav` (where the frame shows the modules, its `nav`: `rail` at first, then
the user's choice, kept per browser and app) with its menu (`FrameNavMenu`), the routes mirrored in the hash (`mirrorInHash`), `RecordPage` (the page
header, tabs, a record's fields with "Edit" and "Delete"), `StatusView` (the `<ui-status-view>` element in React),
`useForm` (a form engine with Zod, whose `field` has the fields' bindings and whose `DialogForm` is picoui's),
`useFlows` (a form dialog then a toast; a confirmation that runs a change then a toast), `DataTable` (the
controller's options and the component's settings as props of one component, with the app's defaults;
`useDataTableController()` a remote control without options), `useTableActions` (New, Open, Edit, Delete),
`useQuerySource` and `useFindSource` (a table's source through TanStack Query), `useSavedTableFilters`, `FileUpload`
(the file upload with the app's texts).

## The board manager

A whole React app on picoui (`src/main/board-manager/`): boards and committees, their meetings, agendas,
minutes and documents, on a fake server in memory. It shows picoui's parts working together, and what an app
adds itself.

- Its architecture is an app's, not a demo page's: `domain/` (types and rules, no UI), `infra/in-memory/` (the fake
  server: repositories on a Zustand store, seeded), `features/<feature>/` (its data hooks on TanStack Query, its
  flows, its tables), `routes/` (TanStack Router's file routes; a route file exports `Route`), `shared/` (the forms,
  the i18n, the layout parts), `app/` (the services, the router, the app's element).
- Its texts: the app's own i18next instance with MessageFormat 2 (`shared/lib/i18n/`, English and German, following
  `<html lang>`), with picoui's translations as it ships them (`locales/`: `ui`) and
  the form engine's (the kit's `locales/`, `formValidation`).
- Its layout: plain elements with the app's
  CSS on the theme's values (the page's `--ui-…` properties; `shared/ui/layout.tsx`: `Stack`, `Group`, `Grid`, `Text`, `Title`, `Badge`,
  `Paper`, `Avatar`, `Anchor`; `app/board-manager.css`, the block `board-manager`; the kit's `kit.css`, the block
  `app-kit`). An icon is given once as its paths (`shared/shared.tsx`): as content (`appIcons`) and as a CSS image
  (`iconImages`: the app frame's modules, the tables' actions).
- The sliders at the end of the app frame's header: a menu of where the modules are (the kit's `useFrameNav`).
- The minutes of an agenda item are a plain text (a textarea field), shown with their line breaks.
- It has no theme of its own: the page's provider's reaches it, so it follows the explorer's settings.
- The route tree is generated from `routes/` into `app/route-tree.ts` (`tsr.config.json` beside the routes) by
  `npm run routes`, the first step of `npm run typecheck`: to be run after a change of the route files, the running explorer
  does not do it.
  - It is checked in, unlike other generated files: picoui's explorer imports the app without a tool of this package. The
    formatters leave it alone.

## The file center

A second whole React app (`src/main/file-center/`): storages, folders and files like a file manager, with
favorites, the recent files and a trash. In the explorer on a fake server in memory, in pico:apps on a real one (see "The
file center's server"). Built like the board manager, on the same kit.

- Its architecture: `domain/` (folders, files, queries, the repository interfaces), `infra/in-memory/` (the fake
  server, seeded) and `infra/http/` (the real one, by a `fetch`), `features/browser/` (the folders and files: the service, the flows, the tables' parts; its
  `index.ts` is the only import path for the other features), `features/home|recent|favorites|trash/`,
  `features/storages/` (for the administrators, see below), `shared/`
  (the icons, the formatting, the i18n), `app/` (the wiring, the routes, the app's element).
- Its routes are made in code (`app/router.tsx`), not from files: no generated tree.
- Two elements around the same app: `app/file-center-demo.tsx` for the explorer (its routes in memory, mirrored in the
  hash; its look the page's) and `app/file-center-element.tsx` for pico:apps (its routes the browser's URLs below
  `/file-center`; its look `host.theme`, whose values it sets on itself as the custom properties its CSS reads).
- The sliders at the end of the app frame's header: the board manager's menu of where the modules are.
- Each of the two elements gives the app its data (`createFileCenterData()`): the repositories, and where the saved filters
  are kept. The features know only the domain's interfaces, not which server answers.
  - What a server cannot do is left out of the interface's object, and the app does not offer it: `content` (without it no
    download), `setShared` (without it a saved filter is only the user's).
- In a folder the user may only view (`isEditable()`), New folder, Upload, Rename, Move and Delete are not shown; the
  folder's subtitle says why. In the Move dialog such folders cannot be chosen.
- What the server refuses is said in the open dialog, which stays, or in a toast.
- The module "Files": the folder tree beside the open folder's table (gone in a narrow app); the breadcrumb is the
  folder's path (the app frame's `crumbs`).
- The folder trees (the side tree, the Move dialog's) are picoui's tree view (`TreeView`), their nodes made
  from the folders (`toTreeNodes`). The side tree's expanded nodes are the app's state: what the user expanded, and
  always the path to the open folder. In the Move dialog the folders that cannot be chosen are disabled nodes.
- Its dialogs' forms are picoui's `DialogForm` with their own state (a name, a target folder), without the
  kit's form engine: one field each.
- English only: its texts are in its code, its i18next instance (the building blocks' texts) stays English.
- Its layout: plain elements with the app's CSS on the theme's values (the page's `--ui-…` properties; `app/file-center.css`, the block
  `file-center`); a share is a `<progress>`. Its icons like the board manager's (`shared/ui/icons.tsx`: `appIcons`,
  `iconImages`), with filled ones (a table's folder, a favorite's star) as content only.

### The file center's server

Its part of the server of pico:apps (`src/server/file-center/`, the entry `./file-center/server`, by `app-api/server`):
the storages, their folders and files, and who may see and change them. Checked by `src/server/tsconfig.json`.

- The access is a storage's, not a folder's: a level per group (`StorageLevel`), or for `everybody`.
  - `view`: see and download. `edit`: also upload, create, rename, move, delete, restore. The highest level of a user's
    groups counts; there is no "deny".
  - No level: the storage and all in it are not there for the user. An id of it is answered like one that does not exist
    (404), while a change with only `view` is 403.
  - A new storage has no level, so nobody sees it. An administrator sets up the storages, but sees what is in one only
    with a level of their own, like anybody.
  - The storages are set up in the Administration of pico:apps, on the file center's page: the app's element
    `administration` (`app/storages-element.tsx`, `features/storages/`), answered by the server's `administer`
    (`/storages`). A storage is made, renamed and given its levels there; it cannot be deleted.
  - A move into another storage needs `edit` in both; what is moved has the access of its new storage.
  - The trash is only for who may edit: a deleted file is no longer there for the others.
  - Read anew with each request, so a change counts at once.
- A change of several folders or files is made for all of them or for none.
- The rules it shares with the made-up data are the domain's (`matchesFile`, `sortFiles`, `liveFolderIds`).
- `src/main/file-center/infra/http/api.ts`: what the app and the server know of each other (the levels, the refusals).
- The contents are files, each named by its id, in the app's folder; the rest is in its database.
- An upload comes in pieces of at most 1 MiB (`/uploads`), and is in its folder only once it is committed. One that is
  given up without a word goes after a day, with the next upload.
- A file's content is always a download, never shown by the browser itself: a page somebody uploaded would run as the user
  who opens it. The app loads it by `host.fetch` as a whole before the browser saves it. Files only, no folders.
- The saved filters of the tables are the user's settings of the app (`host.settings`).
- The favorites are each user's own. The files outlive their owner: they belong to the storage; the owner is a name.
- Its times are UTC.
- Tests: `src/test/file-center.server.test.ts` and `file-center.browser.test.ts` of `pico-apps`, which has the server.

## The organizer

A third whole React app (`src/main/organizer/`): mail, an address book, a calendar and tasks in one, like Thunderbird.
Everything works, through sources its host gives it: mail, the accounts, the address book, the calendar and the
tasks.

- The sources (`domain/mail.ts`: `MailSource`; `domain/accounts.ts`: `AccountSource`; `domain/contacts.ts`:
  `ContactSource`; `domain/calendar.ts`: `CalendarSource`): what the features ask and change, as promises. The app's
  element has them as properties (`mail`, `accounts`, `contacts`, `calendar`), the features read them from a context
  (`app/sources.ts`), through TanStack Query (a `use-….ts` in each feature's folder).
  - Without one (the explorer): made-up sources in the page's memory (`infra/sample-….ts`): what was sent, moved,
    created, changed or deleted stays until the page is loaded again.
    - The work account's inbox has 200 made messages beside the written ones (`infra/mail-data.ts`), so its
      list is as long as a real one (its pages, the scrolling).
  - App Desk gives its own: the mail on real servers, the rest in its database (its `AGENTS.md`).
  - A source of contacts or calendars gives all of them at once (the contacts, the events, the tasks), and the
    pages choose and search among them: one user has few. It never gives no book and no calendar: a user starts with one of each.
  - A change runs through `shared/use-change.ts` (`useChange`): what is cached is asked again, a failure is a toast.

- Its modules: "Mail" (the start page), "Address book", "Calendar", "Tasks" and "Accounts", in the app frame's
  rail, like Thunderbird's spaces. Always the rail: no menu to choose another place for them (the kit's `FrameNavMenu`), unlike
  the other apps.
- "Mail" (`features/mail/`): on the left "Check for new messages" (a subtle button of only an icon, which turns
  while the servers are asked: `useMailRefresh()` asks the folders and the shown messages again), "New message"
  beside it and the accounts' folders (picoui's nav tree, a group per account, which opens and closes,
  the unread messages as badges, a folder's menu by its kind: the right click and a ⋯ at its end); the messages of the chosen folder with a search and a filter; the chosen message with
  its actions and its attachments.
  - Two dividers to drag: between the folders and the messages (picoui's split panel around both sides, the
    folders at least `12rem` and at most half), and between the messages and the chosen one (the list with its
    detail, `resizable`). Both widths are kept on the device (`shared/use-stored-width.ts`, `localStorage`). In
    an app narrower than `64rem` only the messages show (the split panel's `singleBelow`).
  - Writing (`compose-dialog.tsx`): "New message", "Reply", "Reply all" and "Forward" open a dialog with the sender's
    account, To, Cc, Bcc, the subject, the message and files to attach. No drafts.
    - The message is formatted text: pico-tiptap's rich text editor, with a short toolbar (bold, italic, underlined,
      the lists, a quote, a link, undo and redo). No pictures: one in a mail is a file sent along, not an address.
    - A draft has its markup (`MailDraft.html`), and the same without markup (`text`), which the dialog makes of it
      when the message is sent (`plain-text.ts`: a quote's lines with `> `, a list's items marked, a link with its
      address), so a source sends both forms.
    - A draft starts with an empty line, then the account's signature (a plain text, a paragraph each), then what
      it brings along: an answer the message's text in a quote block, never its markup (always whole in the
      editor, and the user can cut it); a forwarded message its head and its text.
  - A message: read, unread, starred, archived, to the junk or another folder, deleted (to the trash; there, and
    without a trash, for good, after a question). A folder: all read, emptied (the trash, the junk), new, renamed,
    deleted.
  - A message's markup shows in a frame of its own that runs no script and loads nothing from the network
    (`message-body.tsx`: `sandbox`, a content security policy). An attachment is saved by a download.
    - Pictures of other servers (a picture that is loaded tells its sender that the message was read): not shown,
      and a line above the message says so (picoui's alert), with "Show pictures". Only for a message that has
      some (its images, the backgrounds of its styles). The answer allows them over `https` only, and counts for
      that message while it is open: another message starts without them.
  - The search and the filter are the source's; and so are the pages: the list shows a page of 50 messages. The
    folders and the messages are asked again every minute: a source has no push.
    - A folder of more than one page has this package's pagination at the end of the list's head, in its `minimal`
      form with the range ("51-100 of 206"), in place of the number of messages. Another folder, search or filter
      starts at the first page; the open message stays open on another page.
- "Address book" (`features/contacts/`): on the left "New contact" and the address books; the contacts of the chosen one
  by the first letter of their last names, with a search; the chosen contact, its details in cards.
  - A contact is created and edited in a dialog (`contact-dialog.tsx`): its names, company and role, its book, its
    addresses and numbers (a row each, with what it is for: `labeled-values.tsx`), its address, birthday and note.
    It needs a name or a company. Deleted after a question.
  - "Write" opens the mail's dialog with the contact's first address, from the first mail account (none: disabled);
    "New event" the calendar's dialog, "Meeting with …", in the first calendar.
  - An address book's menu (the right click, a ⋯): a new one, renamed, deleted with its contacts.
- "Calendar" (`features/calendar/`): three panes. On the left "New event", the month (picoui's date picker; a day chosen
  there is shown in the calendar, and the other way round) and the calendars, each with its color and a checkbox that shows
  and hides its events; in the middle picoui's event calendar; on the right the today pane: the day, the events of today,
  tomorrow and the days after, the next tasks.
  - An event is created by "New event" (on the shown day, from nine to ten) or by a press or a stretch in the
    calendar, and edited in the same dialog (`event-dialog.tsx`: its title, calendar, whole days or times, start,
    end, description), opened from its details, its menu or by a double click on it (so a click's details wait
    250 ms for a second click, and do not show then; Enter shows them at once); deleted there too, after a question.
  - A moved or resized event is saved at once, and shown where it was dropped meanwhile (`useShownEvent`).
  - An event keeps no color: it has its calendar's (`coloredEvents`). Its times are texts without a zone, a day or
    a time on the clock; no moments, no recurring events, no invitations, no reminders.
  - A calendar (`calendar-dialog.tsx`: its name, one of eight colors) is created by the + beside "Calendars",
    edited and deleted, with its events, by its ⋯. Which calendars show is not kept.
  - The today pane's tasks are those due within seven days, of the calendars that show; checking one marks it as
    done, so it leaves the pane.
- "Tasks" (`features/tasks/`): on the left "New task" and which tasks show, beside it their table.
  - A task belongs to a calendar, whose color it has, so the calendars' source keeps it (`CalendarSource`: `tasks`,
    `saveTask`, `removeTask`), and it is gone with its calendar. No source and no lists of the tasks' own.
  - Created and edited in a dialog (`task-dialog.tsx`: what is to do, its calendar, its priority, the day it is due
    or none, how much is done in percent); a row's actions are "Edit" (also a double click) and "Delete", after a
    question.
  - A row's checkbox marks the task as done (100 percent) or open again (0), shown at once and then saved
    (`useTaskDone`); a task that its filter no longer shows leaves the table.
  - The table keeps its search and its sort while the tasks change: it gets another source and loads again.
- "Accounts" (`features/accounts/`): the last module (a person in a circle), the settings of the others: a place
  like them, so the frame's Close is the app's there too. An account is an identity at a provider with up to
  three services, each to switch on and off: mail (IMAP and SMTP), calendars (CalDAV) and contacts (CardDAV).
  - picoui's list with its detail: the accounts with "Add account" above them; the chosen account with its services as
    badges, "Remove", and a tab per topic: "General" (its name, the sender, the signature), "Mail" (a section per
    server), "Calendars" and "Contacts" (the server, then what it has, each calendar or address book to switch).
  - Only the tabs of the services the source has (`services`; App Desk: mail). A password is never read back: an
    empty field keeps the saved one. "Test connection" asks both servers with what the form has.
  - An account's entry of the list has a menu (the list's `menu`: the right click, a ⋯ at its end): "Make default"
    (not the default one's), "Test connection" (an account with mail: both servers, with the saved passwords) and,
    after a line, "Remove".
  - "Add account": a dialog in two steps, the name, the address and the password, then what the source found for
    the address's domain (`discover`); it saves the account with that password for both servers and tests it.
    "Manual setup" skips the lookup and opens the new account's "Mail".
  - The address books and the calendars are no account's: the source's own, whatever accounts there are.
- By the app's own width (container queries): narrower, first the today pane goes, then the left side; at last picoui's list
  shows either itself or the message.
- The messages and the contacts are picoui's list with its detail (`ListDetail`), each entry with the app's own look
  (`message-entry.tsx`, `contact-entry.tsx`) and a menu; above the list `shared/list-head.tsx`.
  - One is chosen at the start only where the list and the content are side by side; a narrow window starts with the list
    (`shared/use-start-selection.ts`).
- `domain/` (a file per topic: the types, and what of them shows), `infra/` (the made-up data, around today, and the made-up sources on it), `shared/`
  (the icons, the formatting, the i18n of the building blocks), `app/` (the routes in code, the app's element).
- English only, its look and icons built like the file center's (`app/organizer.css`, the block `organizer`).
- A view's toolbar (above a message, a contact): the main action outlined, the others subtle; subtle buttons side by
  side have `1px` between them, so they read as one group (the toolbar's CSS, no element for it). Those with only an
  icon, at its end, are as wide as high there, so the icons are close together too.
- Its element's `close` (a function, `null` by default; set before it is connected): what closes the app where it
  is shown, a shell's task. With one its frame has the close button (the kit's `AppFrame`: `onClose`); the explorer
  gives none.

## The time tracker

A fourth whole React app (`src/main/time-tracker/`): how long someone worked on what. So far its layout and its
components, on made-up data: the timer stands still, and nothing is created, edited, submitted or exported.

- Its modules: "Tracker" (the start page), "Timesheet", "Reports" and "Projects", in the app frame's rail.
- "Tracker" (`features/tracker/`): the running timer in one line, below it the entries of the last days, a frame per day
  with its total; beside them today and the week against their targets, and the week's projects.
- "Timesheet" (`features/timesheet/`): a week as a table, a field per project and day, with the totals of both. The
  week can be changed; the totals are the entries', not the fields'.
- "Reports" (`features/reports/`): by time and project the main numbers, the hours per day as stacked columns, and the
  projects as a table. The chart is Chart.js' (`react-chartjs-2`) in picoui's theme (`pico-chartjs`, registered in
  `shared/charts.ts`); a column's numbers are in its tooltip, and the days' totals in the canvas's name.
- "Projects" (`features/projects/`): picoui's data table, with how much of a project's budget is used.
- A project keeps its color everywhere (`infra/sample-data.ts`). The colors' order is chosen so that neighbors in a
  chart differ also for color-blind people, in both color schemes.
- By the app's own width (container queries): narrower, first the summary goes, then an entry's tag and its times.
- Its folders, its look and its icons like the organizer's (`app/time-tracker.css`, the block `time-tracker`); English
  only.
