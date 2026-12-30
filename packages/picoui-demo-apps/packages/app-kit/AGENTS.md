# app-kit

`app-kit`: what an app on picoui needs beyond it, so that the app itself is mostly a description of its business
(`domain-spec`): the forms, the tables, the pages, the routes and the flows made from it, in React. The board manager is its
first user.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- A workspace of the root, private (`"private": true`), never published under this name.
- `package.json`'s `exports` point to the source: the apps read it as it is, with no build.

## The entry (decided)

- One entry, `app-kit` (`src/main/index.ts`): the views in React, and nothing for another framework: `defineApp`,
  `entityModule`, `page`, `related`, `listOf`, `appElement`, `AppRoot`, the router, the lists, the forms, the flows, the
  hooks, the ports of the views (the saved filters, the current user) and the app's texts.
  - It loads on a server, too: no element is made there.
- An app that is not in React has `domain-spec` for its business, and views of its own on picoui.
- The models of the views (see "The models of the views") are outside `src/main/react/` and import nothing of it, nor React.
  They may load `domain-spec`, Zod, TanStack Query's core and picoui (its main entry and `picoui/internal`). A test checks it
  (`src/test/boundary.test.ts`).
- The business is `domain-spec`'s, a package of its own beside this one (see its `AGENTS.md`): the fields, the entities, the
  actions, the rules, `defineDomain`, the data provider and the files' port. An app imports it from there; the kit exports
  nothing of it again.
  ```ts
  import { defineApp } from 'app-kit';
  import { inMemoryProvider } from 'domain-spec';

  const data = inMemoryProvider(domain, { seed });
  const app = defineApp({ domain, title: 'Board Manager', modules: { boards: board, meetings: meeting } });
  ```
  - `defineApp` refuses a module, a tab or an action's change of an entity that is not one of the domain's.

## The stack (decided)

- Concrete, fixed for every app's views: picoui (every element and component), and React 19. Abstract,
  behind a port, for the rest: the backend, the texts, the files, the current user.
- Zod 4 only inside the kit (its form engine), never in its API, like TanStack Query's core (its cache).
- Peers: `domain-spec`, `picoui`, `zod`, `@tanstack/query-core`, `react`, `react-dom`. No
  i18next, no router's library, no UI library.
- No re-exports of picoui: an app imports picoui's fields and components from `picoui/react`, and only what the kit
  adds or wraps from the kit.
  ```tsx
  import { TextField } from 'picoui/react';
  import { useForm } from 'app-kit';
  ```

## The modules (decided)

- The views are not in the entity: a module describes them (`entityModule(entity, { … })`: the list's columns and
  default sort, the form's fields, the record page's fields and tabs). So an entity has several views (all meetings,
  my meetings), apps share entities and show them their own way, and the backend and the tests need only the entities.
- Every place of a description takes three forms, so it is short where the kit's choice is right and open where it is
  not; never a further option for a special case:
  1. Nothing, or a short form: the kit chooses the rest.
  2. An object: single details of it.
  3. A component of the app's in that place; everything around it stays the kit's.
  - A module: the entity alone (`{ boards: board }`), `entityModule(…)`, or a page's component.
  - `list`: its columns (`['name', 'people']`), `{ columns?, hidden?, sort?, filters?, detail? }`, or the module's page.
    Without columns: every field, the title first, long texts hidden. `filters`: the fields with a filter, columns or not;
    without it every column has one whose type allows it. The entity's own filters too (`filters: ['start', 'attendee']`):
    a relation, a choice or a boolean, of one value, which its rule gets as it is; only where they are named. `detail`: the fields an expanded row shows, those with a
    value; a row without any does not expand.
  - `form`: its fields (in rows and sections, see below), or the content of the form's dialog (`FormContentProps`: `form`,
    `fixed`). Without it: every field that is edited.
  - `page`: its overview's fields (in rows and sections), `{ subtitle?, fields?, actions?, tabs? }`, or the record's whole page. `fields` may
    be a component too: the overview.
  - Rows, sections and tabs, one notation for a form's fields, a page's and `EntityRecord`'s: an inner array of fields is a
    row, an object with `section` a section, an inner array of sections has them side by side, an object with `tab` a tab.
    Only how it looks: the data stays the same, and is edited and saved as one.
    ```ts
    fields: [
      'title',
      { section: 'schedule', fields: [['start', 'location'], 'board'] },
      [{ section: 'details', fields: ['status'] }, { section: 'people', fields: ['chair', 'guests'] }],
      { tab: 'minutes', fields: [{ section: 'summary', fields: ['summary'] }] },
      { tab: 'papers', fields: ['documents'] },
    ],
    ```
    - A section's heading and a tab's label are the app's text of the entity and its name (`meetingSchedule`), else the name's words. One
      whose fields are all not asked for (`onlyIf()`) goes with its heading. No section in a section, no
      tab in a tab or a section.
    - A row in a narrow place: its fields below each other; sections side by side likewise.
    - Tabs after each other are one bar of them. A submit that fails opens the tab of the first field on the page with a
      message (picoui's request to show it, `focusRevealed`), also in a form of the app's own with picoui's tabs.
    - A dialog of a form with sections side by side is `wide` without a `width` of its own.
  - A field in any of them: its path, or `{ field, render }`: `render` gets the record, in a form the field's binding.
  - A tab: the entity whose records point to this one, `related(entity, list)`, `listOf(entity, where, list)` (each
    list as above), or a component. Its list has besides:
    - `actions`: an action, or `{ action, icon?, width?, maximizable? }`: with an icon it is a button of each row too.
    - `related` only: `group`, `numbered`, `sum` (see "Records with an order").
  - The components get what the kit has loaded (`RecordTabProps`: `record`), and may use its parts (`EntityList`,
    `EntityRecord`, `FormFields`, `useRecordFlows`, `RecordLink`).
  ```tsx
  const meeting = entity('meeting', {
    fields: {
      title: text({ required: true }),
      board: belongsTo(() => board, { required: true }),
      start: dateTime({ required: true }),
      location: text(),
    },
    title: 'title',
  });

  const meetings = entityModule(meeting, {
    list: { columns: ['start', 'title', 'board'], sort: 'start' },
    form: ['title', 'board', 'start', 'location'],
  });
  ```

- An entity's list in a view of the app's own: `<EntityList entity={meeting} />`, the same table as a module's and a tab's.
  - Its columns, filters, sort, search, pages and actions follow from the entity and its module; each is said only where
    it is another one: what a module's `list` takes, and besides `where`, `fixed`, `actions`, `open`, `title`, `subtitle`, `name`,
    `group`, `numbered`, `sum`. Typed by the entity.
  - With `columns` of its own, the module's `hidden`, `sort` and `filters` do not count.
  - Its lists and conditions may be written in the render: they are compared by what they say.
  ```tsx
  <EntityList entity={meeting} columns={['start', 'title']} sort={{ start: 'desc' }} filters={['start', 'board']} />;
  ```
- An entity's first records in a card, for a start page or a dashboard: `<ListCard entity={meeting} />`, each record its
  title as a link to its page.
  - `textKey`: the key of its texts, the whole one (`meetingUpcoming`: the heading, `…Help` a line below it, `…Empty` what
    it says without records); without it the heading is the entity's name.
  - `where`, `sort`, `limit` (5): which records. The heading's badge has their number in all, a last line how many more
    there are.
  - `start` (before the title), `subtitle` (below it), `end`: one type for all three, `RecordPart`: fields, shown by their
    type, or a function of the record that gives any content. Several (also an array of the function's) have a dot
    between them, empty ones are left out. No `render` of a whole entry.
  - `where` is the same from render to render: "from today", never "from now", which would load again each time.
  - A failed load says so in the card, with "Try again".
  ```tsx
  <ListCard
    entity={meeting}
    textKey="meetingUpcoming"
    where={{ status: 'planned', start: { min: today } }}
    sort="start"
    start={(each) => <DateTile date={each.start} />}
    subtitle={['board', 'start']}
  />;
  ```
- A record in a view of the app's own, shown and edited in its place: `<EntityRecord entity={meeting} id={id} />`.
  - It loads the record and shows its fields as labels and values; "Edit", only where the user may, makes form fields
    of those that may change, with "Save" and "Cancel" (with changes it asks first). Every row stays at its place: what
    does not change there is still a value (a computed one: the saved record's). What only the form has comes first (on
    a record's page the title, its heading). A form that is a component of the app's takes the place of all rows.
  - "Edit" (primary, like "Save") is below the values, "Save" and "Cancel" below the form's fields: each in that
    column, at its start.
  - Its parts (`recordPartsOf()` of `record/placed-fields.ts`) are grids of fields, below or beside each other, and tabs. The
    open tab stays when the form takes the place of the values; another record starts with the first one. The buttons are
    in the last grid, in line with its fields; after tabs or sections side by side below all of them. With sections side by
    side it is at most 1240px wide, else 820px.
  - The labels stay beside the fields, by picoui's form layout. The fields of a row have a pair of columns each, a label's
    and a value's, in line over all rows and sections of a grid, shown and edited alike; at most three
    side by side (two below `50rem`, one below `36rem` of the grid's own width), more go on in the next line. A row of
    one field takes one pair, not the whole width.
  - Saving, its toast and its messages are those of the dialog of "Edit" in a list (`flows.edit`).
  - The overview of a module's record page is the same view, so the page's header has no "Edit"; only a page whose overview
    is a component of the app's has it there, with the dialog.
  - `fields`: the fields it shows, in their order. Edited, each has the form field of its type (a field's `render` is
    only for showing it), a group as a whole.
  - Without `fields`: the title and the fields of the module's page (else every field), and the module's form.
  - Unsaved changes are not lost by leaving: a link, a tab of the page, Back and Forward (the app's and the browser's) ask
    first ("Discard your changes?"), closing or reloading the page by the browser's own question. While it is being saved
    the app waits, and stays when that fails. Another page of the page the app is in (its `[hidden]`) asks nothing: the
    form stays there.
  - Another `id` starts anew: a form that is open is given up without a question.
  ```tsx
  <EntityRecord entity={meeting} id={id} fields={['title', 'board', 'start']} />;
  ```
- A record page's `tabs`, when given, are exactly the ones it names, in their order. Without `tabs`: one per relation
  that points to the entity. No tab is named `overview`: that is the page's first one.
- A module's, a page's, the app's and a list action's `icon`: a CSS image (`url(…)`), drawn in the color of its place, or an
  element (React's icon sets: `<TbCalendar />`), its SVG as large as its place.
  The kit's own are `iconImages` (`add`, `edit`, …), for an app's own tables and buttons.

## A form and a table in plain React (being tried)

`EntityForm` and `EntityTable`: the way app-kit is to go (`../domain-spec/DESIGN.md`, "In `app-kit`"), beside the modules'
descriptions, on today's domain-spec. The board manager's meetings are their first use.

- `<EntityForm entity id fixed title remove actions onCreated onCancel>`, its content a function of the fields' components
  (`<field.title label={t('title')} />`, a group's `field.address.city`): shows the record, edits it in its place, creates one
  without an `id`. Every label is the text itself.
  - The model is `record/entity-form.ts` (`createEntityForm()`), its saving that of the dialogs (`flows.editForm`, `flows.createForm`).
    It has every field that is edited; one with a message that the content leaves out is reported (`console.error`).
  - A form in the content of another one (the minutes of each agenda item) has a smaller heading, and its head does not stay.
    With changes in it, "Edit" of the form around it asks first, as its place may go then (`nest()` of the model).
  - The buttons are in its head, which stays while the page scrolls. `actions`: the entity's, while the record shows,
    only those possible for it (no disabled button).
  - The `<form>` is empty and beside the content, which may have forms of its own: the fields and "Save" name it by its id
    (`form`), a field's elements after each of its renders (`linkFields()`), so also those of `render`.
  - A field is in a `FormSection` without a heading, which passes the form layout on; a field that does not change is still a value,
    in a new record nothing.
  - The fields before the first `FormSection` (itself among the content's children) have a form layout of their own, so their label column
    is only as wide as their labels; all from there on share one.
  - `FormTabs` reads its `FormTab`s, its direct children, and is itself the whole content: then each tab has its own form layout. Of a
    record only the shown tab is rendered, of a form all.
    - `name`: the tab's part of the path (`#/meetings/m1/agenda`) on a record page that is a component of the app's; the first tab, and one
      without a name, has the record's own path. While the record is edited the path stays, as leaving it would ask for the changes.
  - A new record: `onCreated` and `onCancel` say where to go; without them the next new one starts. `fixed`: the values it gets and
    does not ask for (its parent's id).
  - The same form in a dialog of the app's, picoui's own: `dialogs.form({ title, content: <DocumentForm id={id} />, buttons })`. There it
    has no head: the title and the buttons are the dialog's, `title`, `remove`, `actions` and `onCancel` do nothing. The record is edited from
    the start, the dialog's button saves it, and `onCreated` runs before the dialog closes. No dialog and no hook of the kit's.
    - It knows by picoui's `useInFormDialog()` (`picoui/react/internal`) and is the dialog's `DialogForm`; the dialog's `<form>` is
      around it, so it has none of its own.
  - A refused delete is a toast, as everywhere in the kit.
- `<EntityTable entity columns onOpen onEdit onNew removable>`: the entity's list with its headings given, and only the buttons it
  is told: "Open", "Edit", "New" (a link's "Add"; a file's "Upload" and "Download"), what they do being the app's (a page, a form in a dialog), and with `removable` "Delete" for the selected rows, after the kit's question. A column is a heading, or
  `{ label, render, hidden }`.
  - `detail`: what an expanded row shows, a function of the record; one for which it gives nothing does not expand. A function, unlike
    `columns`: the table sorts and filters by the columns, the detail is only content.
  - Records with an order of their own whose parent `where` names are dragged to their places, with no prop for it; `numbered` and
    `group={{ by: 'section', sum: 'duration' }}` as in "Records with an order". There is no "Manage": the groups' own table is the app's.
  - `actions` and `rowActions`: the app's own buttons above the rows and in each row (`label`, `icon`, `onClick`). A double click runs
    `onOpen`, else the first of `rowActions`, else `onEdit`.
- `entityModule(…, { create })`: the page of a new record, `#/meetings/new`.
- Not there: a related record's field (`'board.name'`, `show`), which needs the new domain-spec; the right to create ("New" shows with
  `onNew`).

## Records with an order (decided)

- An entity with an `order`, in a list of one parent's records (a tab; `where` names the parent): dragged to their
  places, all on one page, never as cards, not sorted and not filtered; a search keeps the numbers of the whole list.
  ```ts
  agenda: related(agendaItem, {
    columns: ['title', 'presenter', 'duration'],
    group: 'section', // a relation whose records have an order within the same parent
    numbered: true, // 1, 2, … or 2.1 within a group
    sum: 'duration', // in each group's header
  }),
  ```
- `group`: the groups in their order, the empty ones too, the records in none last ("Other"). `defineApp` checks that
  the groups have an `order` within the same record.
  - A record dragged into another group gets it as its value, with its place in one `move`; that is no save (no
    `onSave`).
  - "Manage {groups}" opens the kit's own list of them in a drawer (`flows.manage`): each change is saved at once, a
    delete asks first; no draft, no "Apply".
  - Without a group the list is flat, and a record's form does not ask for one.
- `useOrderedList(entity, { where, group })`: the same groups and numbers for a view of the app's own.
- `list/ordered-list.ts` has all of it without React; `list/entity-list.ts` makes the table of it.

## Forms (decided)

- A group (`group()`):
  - The form: its fields under a heading of their own (picoui's `FormSection`), bound by their path
    (`field.address.city`). The table: each inner field may be a column, sorted and filtered by its path
    (`address.city`), and a column of the whole by `format`. The record page: a section.
- A list of sub-records (`list()`):
  - The form: a section with "Add" in its header and a remove button per item. `display: 'table'` (the default): an
    item's fields in one line, their labels above the first one; below each other in a narrow form, and where a field
    needs the room (a long text, a group, files). `'stack'`: always below each other.
    - Each item is a form of its own (`form/form-list.ts`), its fields named by their place (`lines.2.quantity`), where
      the backend's messages find them; `min` and `max` are the list's. A new record starts with `min` items.
    - The focus: on the new item's first field, on "Add" after a removal.
  - A column: the number of items; the record page: the items as a small table.
- Files in a form (`form/form-files.ts`): those the record has, each a link with a remove button, and picoui's file upload
  for more. An upload is staged until the form is saved with it; what a save did not take is discarded when the form is
  given up, done or reset. What a closed page leaves staged is the backend's to clear.
- An emptied field is among the submitted values, as `undefined`: so it clears the record's value.
- A link (`link()`) has no module, page or list of its own: it shows on both records.
  - A tab on each side (`show`: `tab`, the default): the other records with their columns and the link's, "Add" (a
    dialog: the other record and the link's fields), "Edit" (the link's fields only), "Remove" (the link, never the
    record); a filter by the other side in each side's list. A link without fields may be a field of one side's form
    instead (`show: { document: 'field' }`: a choice of several records).
- `openForm`'s dialog has the dialogs' `medium` width: room for a row of two fields; `wide` with sections side by side.
- `useForm` and `openForm` (a form in a dialog) take fields or an entity and give typed values; field names are
  checked at compile time (`bind`).
- `createFormValidation(schema)` for a form outside the field types: any schema of Standard Schema (Zod, Valibot,
  ArkType; its types copied, no dependency), `validate(form)` (checks, shows the messages on the fields of the same
  name) and `values(form)` (the checked, typed values), on any `<form>`, also a dialog's (`validate`,
  `nativeValidation: false`).

## The models of the views (decided)

- What a view shows is worked out by a model without React; the component only follows it and renders. So the logic is
  tested without rendering.
  - Where picoui has a component that takes data, the kit has a model of that data: an entity's list
    (`list/entity-list.ts`, `createEntityList(kit, options)`) gives the parts of picoui's data table (its columns,
    filters, actions, source) and its settings. It is a `Watch`; `update(kit, options)` may be called with each render:
    a part of which nothing changed stays the same object.
  - A record's page (`record/record-page.ts`, `createRecordPage(kit, options)`) is such a model too: it loads the record
    and says its title, badges, subtitle, buttons (disabled where not possible), tabs and what the shown tab has (the
    record's view, a list's options, the app's own content). The component has only the template of picoui's components.
  - A record in the app's own view (`record/entity-record.ts`, `createEntityRecord(kit, options)`): its fields or its form
    as content, and `edit()`, `save()`, `cancel()`.
  - Where the kit draws markup of its own, a custom element on picoui's component library and its virtual DOM: a value
    that is more than a plain text (`record/value-element.tsx`: links, badges, lines), in a cell and on the record page.
    What it draws is said by data (`record/value-content.ts`, `valueContentOf()`).
- `C` in this code is what is rendered (`ReactNode`): the app's own content (a column's `render`) goes through it
  untouched.
- What the models need of their app and of React is one object (`ViewKit`, `shared/view-kit.ts`): the data, the cache,
  the texts, the router, the flows, the saved filters, the modules, and how a value and a component of the
  app's that gets a record are rendered (for the models such a component is an `object`). Made at one place,
  `useViewKit()`.
- A value's link is one to the app's hash, which the router follows like any other link to it.
- A form (`form/form.ts`, `createForm(source, options, texts)`) is a `Watch` too: its bindings, its messages, its submit
  and the focus on the first field with a message. It knows the `<form>` by an element in it (`attach()`).
  - Its fields (`form/form-fields.ts`, `formFieldsOf()`) are data: which of picoui's fields, its binding, its settings
    (options, a relation's `load`), rows and groups. `FormFields` has a component for each kind. No custom element of all
    fields: fields in a shadow root would not belong to the `<form>` around it.
- A form's dialog (`form/open-form.ts`) and the flows (`record/flows.ts`) work on picoui's dialogs and toasts
  (`shared/overlays.ts`: what is used of them). React gives only two contents: a form in a dialog (`showForm`) and the file upload (`showUpload`).
  - The form is made before its dialog, whose loop asks it: each submit, and each request to close (with changes: the
    discard question). "Create another" starts the form anew.
  - A refused submit moves the focus to the first field with a message.
  - After a conflict the record is loaded again: once the form is given up, the record shows as it is now, and "Edit"
    starts from that.
- The app's frame (`app/app-frame.ts`, `createAppFrame(kit, app)`) is a model of picoui's app frame: the modules, the
  crumbs (a record by its title), the menu of where the modules show, and what the path leads to, as data
  (`FramePage`: a list, a record's page, a component of the app's, not found).
- An app's description is read by `dsl/app.ts` (`createDefinitions(isComponent)`), into the types of `app/app-spec.ts`.
  `react/dsl/app.ts` says what a component is, and exports `defineApp`, `entityModule`, … with React's types.
- "Delete" on a record's page leads to the list of the module the page is in.

## Actions (decided)

What an action is: `domain-spec`.

- The kit makes the button (disabled, with a tooltip, when not possible), the question or the form dialog, the
  spinner, the toast, the error as the dialog's note, and the refresh.
- The form of an action on one record starts with the record's values of the same names, its title below the dialog's.
- A double click on a row that opens nothing (no page, no file) runs the list's first action on one record, else
  "Edit".

## The backend (decided)

- Ports and adapters: the kit knows only four ports, which `AppRoot` and `appElement` take (`data`, `files`: `domain-spec`'s;
  `user`, `savedFilters`: its own), besides picoui's `I18nAdapter`.
- The current user's port (`UserProvider`): `current()` (`CurrentUser`: `id`, `name`, `email?`, `picture?`; `null`
  when signed out), `onChange(listener)`, `signOut?()`. The top bar's user and its menu come from it; the rights come
  with the records (`can`), never from the user's roles in the client.
- The saved filters' port (`SavedFilterStore`): `list`, `save`, `remove` and `setShared?` per list, by its module's
  name; without the port the lists have no saved filters, without `setShared` nothing is shared.
- Its adapter of the saved filters: `localSavedFilters` (the browser's `localStorage`, with the made-up shared ones of
  others). The backend and the files in memory are `domain-spec`'s.
- What was loaded is kept in a cache without React (`data/data-cache.ts`, `createDataCache(domain)`), with the keys (`data/queries.ts`), the changes with their refresh (`data/data-changes.ts`) and the
  tables' sources (`list/row-source.ts`).
  - Built on TanStack Query's core (`@tanstack/query-core`), which only that file knows: loads shared and canceled, 30
    seconds until data is old, a failed list tried again. No TanStack package for a framework.
  - A component follows a `Watch` (`state()`, `subscribe()`; another key is another watch) by `useWatch` of
    `react/data/queries.ts`, below `useRecord`, `useList` and `useData`.
  - `AppRoot` makes one per domain and data provider: another provider starts with nothing loaded.
  - Never in the kit's API: no `queryKey` and no `QueryClient` in an app.
- What depends on a change is refreshed by the kit, from the relations (a saved meeting: the meetings' queries and its
  board's); data outside the entities names the entities it depends on (`dependsOn`).
- A table of the app's own (picoui's `DataTable`, for rows made of several entities): `useDataSource(key, load,
  dependsOn)` gives its source, cached and refreshed like the kit's lists. On a page it is in a
  `<div className="app-kit__table">`, by which the page gives it the rest of the height: its rows scroll, not the page.
- A relation's filter in a list: a select with the records' titles for up to 50 of them, so a saved filter shows
  names too; more: an autocomplete, where a saved value shows its id.

## The router (decided)

- The routes follow from the app's definition (its modules: an entity's list and record page, or a page of the app's
  own); the app writes no route table.
  - `/meetings` a module, `/meetings/m1` a record, `/meetings/m1/agenda` its tab: a tab's key is its path (one of the
    kit's own choice: the other entity's module). A tab is a step of the browser's history; an unknown one shows the
    overview.
  - `page(SettingsPage, { pages: { users: UsersPage } })`: the pages below one of the app's own (`/settings/users`), one
    level; the page itself links to them.
- The router is the kit's own, without React (`src/main/router/`), never in its API:
  - `paths.ts`: a path has at most three parts (the module, the record, its tab), so a route is read from it by its
    parts: no patterns, no route table.
  - `hash-router.ts` (`createHashRouter`): the app's place in the page's hash, in step with the browser's history. It
    keeps a history of its own, whose Back and Forward skip the entries of the page's other apps.
    - `guard({ isNeeded, ask, discard })`: what is asked before a path is left. Without something to lose the app moves at
      once. The browser's Back has moved already: only when the user stays it is brought back. A deleted record's page is
      left `unasked`.
- The URL is the hash (`#/meetings/m1`, with a `hashPrefix` `#board-manager/meetings/m1`): it works on any server,
  XWiki's too.
  - The `AppRoot` has the router of its `AppRouter`, so the content of the dialogs, which picoui's root renders, has it too.
  - The app writes it only while its element is shown (not inside `[hidden]`), and writes it again when it is shown.
  - Without a start page `/` is the first module's path.
- A page that throws shows an error in its place (`page-boundary.tsx`); the frame stays, and another path tries again.
- Links go to records, not to URLs, and are typed (`navigateTo(meeting, id)`, `<RecordLink to={meeting} id={id}>`,
  with `tab` to one of its tabs, `to={UsersPage}` to a page of the app's own by its component);
  a click with a modifier opens a new tab like a link. `RecordLink`, and a `url`'s and an `email`'s value, are
  picoui's `Link`; the kit has no link look of its own.
- The crumbs from the relations; Back and Forward from the browser's history; a table's page, sort and filters in the
  query string; a module's code loaded on its first visit.
- Not in it: loading data before a page shows (the kit's queries do that), nested layouts, typed search parameters of
  any shape, server rendering.

## Texts (decided)

- Only picoui's `I18nAdapter`: no i18n library. The kit's own texts have English built in; with an adapter they are
  translated.
- The app's texts through a typed hook of the kit on the same adapter (`useTexts`), their keys from an English master,
  like picoui's `texts/en.ts`.
- An adapter for i18next may come as an entry of its own (`app-kit/i18next`), optional.

## The code (decided)

- Built anew, not moved: the apps' kit (`../../src/main/kit/`) and the apps on it stay as they are; what fits is
  copied from it (the icons).
- `src/main/`: `api/` (the public types, a file per topic), `dsl/` (an app's description), `app/` (the frame, the modules' lookups, an app as it is read), `data/` (the cache with its queries and changes), `form/`
  (the form engine: the leaves with their Zod schemas, the core, the form, its fields, its dialog), `list/` (an entity's
  list, the tables' filters as a query, their sources, their relations' options, the saved filters), `record/` (a
  record's page, a record in the app's own view, the flows, a value's content and element), `shared/` (the model's lookups, the values' compare, what
  the models need of React), `router/` (the hash's router, the paths), `texts/` (the kit's English texts).
- `src/main/react/`, in the same folders: `api/` (the views' types, the forms'), `dsl/` (`defineApp` and the
  modules, typed),
  `data/` (the hooks on the cache), `form/` (`useForm`, `FormFields`, `useOpenForm`), `list/` (`EntityList`, `EntityTable`, `ListCard`), `entity-form/` (`EntityForm`, its fields and tabs), `record/`
  (`RecordPage`, `EntityRecord`, the flows, the values' views), `app/` (`AppRoot`, `AppRouter`, `appElement`, the links), `shared/` (the
  context, the icons, what the views need of React), `texts/` (`useTexts`).
- The types of an app's description have a parameter for what is rendered (`shared/typed-views.ts`,
  `form/typed-form.ts`), which `react/api/` fills in.
- The kit's CSS (the block `app-kit`): `shared/kit-styles.ts`, a `<style>` that the app adds to its document or shadow
  root, first in it, so the app's CSS wins.
- The texts' keys: flat camelCase from the parts (`organization`, `organizationPlural`, `organizationAddressCity`,
  `meetingStatusPlanned`, `meetingCancel`); the kit's namespace `appKit`. Without a text: the key's words.
  - A text with values is a function of them and the locale.
  - Texts that show only where the app has one: a list's subtitle, a field's description, a delete's note, an action's
    question, toast and "keep" button (their keys: the TSDoc of `AppTexts`).
- `defineApp` checks the modules, and throws.
- `appElement({ root, hashPrefix })`: the app as a custom element (light DOM) for a page that registers it; with
  `hashPrefix` its routes are in the page's hash after it.
- Tests: Vitest in jsdom with picoui's setup (`src/test/setup.ts`), also for the types (`expectTypeOf`): the DSL, the
  models, the form engine, and in `react/` the whole app; `*.server.test.ts` in plain Node. `npm test` in the folder.

## Not yet

- The user in the frame, a table's state in the query string, modules loaded on their first visit.
- The kit's translations (`locales/`), the i18next adapter.

## Open

- Zod out of the form engine, once the field types give what it reads from Zod (required, limits, error codes,
  the values' conversion).
- Signing in (picoui's login with the user's port, or the backend's own page as XWiki's).
- The board manager and the file center onto this package, in place of the apps' kit.
- Published or copied into projects, once its API has settled.
