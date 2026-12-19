# app-kit

`app-kit`: what a React app on picoui needs beyond it, so that the app itself is mostly a description of its business:
its entities described in TypeScript, and from them the forms, the tables, the pages, the routes and the flows, on a
backend behind a port. The board manager is its first user.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- A workspace of the root, private (`"private": true`), never published under this name.
- `package.json`'s `exports` point to the source (`src/main/index.ts`): the apps read it as it is, with no build.

## The stack (decided)

- Concrete, fixed for every app: React 19, picoui (every element and component). Abstract, behind a port, for the
  rest: the backend, the texts, the files, the current user.
- Zod 4 only inside the kit (its form engine), never in its API, like TanStack Query and TanStack Router.
- Peers: `picoui`, `react`, `react-dom`, `zod`, `@tanstack/react-query`, `@tanstack/react-router`. No i18next, no UI
  library.
- No re-exports of picoui: an app imports picoui's fields and components from `picoui/react`, and only what the kit
  adds or wraps from the kit.
  ```tsx
  import { TextField } from 'picoui/react';
  import { useForm } from 'app-kit';
  ```

## Entities (decided)

- The app describes its entities in a typed DSL in TypeScript, read at run time: no generated code, no YAML. The types
  of the records, the form values and the queries follow from it.
- It describes facts about the business, not the look: the fields and their types, the relations (with what a delete
  does), the computed values (a count), the actions besides New, Edit and Delete (when they are possible, whether they
  ask first), and the record's title field (its links, crumbs and questions). A field's type decides its form field,
  its column, its filter and its sort.
- The views are not in the entity: a module describes them (`entityModule(entity, { … })`: the list's columns and
  default sort, the form's fields, the record page's fields and tabs). So an entity has several views (all meetings,
  my meetings), apps share entities and show them their own way, and the backend and the tests need only the entities.
- Not in it: layouts, colors and conditions between fields (a component of the app's replaces the standard one),
  rights (the server sends what a record allows), business logic (the backend's), texts (a file per language whose keys
  are checked against the description).
- It covers only the standard case: anything else is a plain React component in the same place, never a further option
  of the DSL.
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

- What else an entity can say (found by board-manager-next's sketch, `../board-manager-next/src/main/definition.ts`):
  - `computed(field)`: a value of any field type the backend computes, read only, sortable and filterable (a board's
    chair as a link, a person's boards, the minutes' state as a choice); the in-memory adapter gets a function each.
  - `order: '<parent field>'`: an order of its own within its parent (a position the kit and the adapter keep),
    changed by dragging in its tab (the data provider's `move`).
  - `file: true`: a record that is a file (its name, type, size, who uploaded it and when, from the files' port);
    "Upload" of several in place of "New", "Download", "Edit" renames.
  - `filters`: filters the backend knows besides the fields (`attendee`: the meetings of a person's boards);
    `listOf(entity, query)` makes one a record page's tab.
  - `belongsTo`'s `among`: its choice of records limited by the record's own values, a query of the other entity
    (`(values, { get }) => ({ boards: [...] })`: `get` loads a record while the form is filled in).
  - `choice`'s `tones`: a badge per value (picoui's badge tones) in the column and on the record page. A choice sorts
    by the order of its values.
  - A field's `unique` (checked by the backend, shown on the field); a link's `sort` (its tabs' order).
  - "New" in a `hasMany` tab sets the parent, and its form leaves that field out.

## Forms (decided)

- The field types (`text`, `date`, `choice`, …) are the basis, not the entities: `fields({ … })` describes any form (a
  sign-in, an action's parameters, a search), an entity is fields and more. The values are typed by them
  (`ValuesOf<…>`), a rule of the app's own is a typed function (`check: (value, values) => …`).
  ```ts
  const login = fields({ username: text({ required: true }), password: password({ required: true }) });
  ```
- Dates and times are Temporal's in the app's types (`date()`: `Temporal.PlainDate`, `dateTime()`:
  `Temporal.PlainDateTime`, with `zone: true` a `ZonedDateTime`, `time()`: `Temporal.PlainTime`); strings only at
  the edges (the data provider's JSON, picoui's date field), converted by the kit. Compared by value
  (`compare`, `equals`), also in the kit's check for unsaved changes.
- The field types of the first version, each with its value, its picoui field, its column, its filter, its sort and
  its check: `text` (`TextField`), `longText` (`TextareaField`), `email` (`EmailField`), `url` (`TextField`, a link in
  the column), `password` (`PasswordField`, never a column), `number` (`NumberField`), `boolean` (`Checkbox` or
  `Switch`), `choice` (`SelectField`, `RadioGroup` for a few; `multiple`), `date`, `dateTime`, `time` (`DateField` in
  its mode), `files` (`FileUpload`: the uploaded files' ids).
  - Options of every type: `required` (the value's type not optional, the mark `*`), `default`, `readOnly` (shown,
    never edited: e.g. a status an action sets), `check`.
- Relations: `belongsTo(() => other)` (the other record's id; a select or an autocomplete, a link in the column, a
  choice of records as the filter; `onDelete`: `restrict`, `cascade`, `clear`), `hasMany(() => other, field)` (no
  field: the reverse side, a tab of the record page). A computed value: `count(() => other, field)` (the backend's,
  read only, sortable).
- Nested objects (a value object: no id, no existence of its own): `group(fields)`, the group any `fields({ … })`,
  reusable (an address, a delivery and a billing address).
  - Its value is always an object, an empty one with every field empty. All or nothing: its inner `required` applies
    only once a field of it is filled; `group(fields, { required: true })` always.
  - The form: its fields under a heading of their own (picoui's `FormSection`), bound by their path
    (`field.address.city`). The table: each inner field may be a column, sorted and filtered by its path
    (`address.city`), and a column of the whole by `format`. The record page: a section.
  - How it is stored is the adapter's business (a nested object, columns of their own, an XWiki object).
  - Not in it: rules between its fields (a `check` of the group, later), the group as one compact field.
- Lists of sub-records: `list(fields, { min, max })`, the items any `fields({ … })`, without ids of their own (the
  kit keys them internally): parts of the record (an aggregate), edited in its form and saved with it, all or nothing.
  Parts edited on their own, or more than about a hundred, are an entity of their own (`hasMany`).
  - The form: picoui's list field (`<ui-list-field>`, its design open), `display: 'table'` (a row per item) or
    `'stack'` (an item's fields under each other); an item's error on its field (`lines.2.quantity`), `min` and `max`
    on the list.
  - The table: the number of items or `format`; the record page: the items as a table.
  - Not in it: lists in a list's items, totals in the client, filters by the items.
- Relations of many to many: `link(name, { between, fields?, show? })`, the link a small entity of its own between
  two (a board's members with their role and since when: the link's data, neither the board's nor the person's).
  - Two records are linked once at most. No module, page or list of its own: it shows on both records.
  - A tab on each side (`show`: `tab`, the default): the other records with their columns and the link's, "Add" (a
    dialog: the other record and the link's fields), "Edit" (the link's fields only), "Remove" (the link, never the
    record); a filter by the other side in each side's list. A link without fields may be a field of one side's form
    instead (`show: { document: 'field' }`: a choice of several records).
  - A deleted record takes its links with it, always.
  - Not in it: links of more than two entities, a history of links beyond plain fields (`since`, `until`).
  ```ts
  const membership = link('membership', {
    between: { board: () => board, person: () => person },
    fields: { role: choice(['chair', 'member', 'guest'], { required: true }), since: date() },
  });
  ```
- `openForm`'s dialog has the dialogs' `medium` width: room for a row of two fields.
- `useForm` and `openForm` (a form in a dialog) take fields or an entity and give typed values; field names are
  checked at compile time (`bind`).
- `createFormValidation(schema)` for a form outside the field types: any schema of Standard Schema (Zod, Valibot,
  ArkType; its types copied, no dependency), `validate(form)` (checks, shows the messages on the fields of the same
  name) and `values(form)` (the checked, typed values), on any `<form>`, also a dialog's (`validate`,
  `nativeValidation: false`).

## Actions (decided)

- What is done besides New, Edit and Delete, with a meaning of the business (cancel a meeting, approve the minutes):
  `action(entity, name, { params?, confirm?, when?, changes?, target? })`.
  - `params`: any `fields({ … })`, asked in a form dialog. `confirm`: a question first (`true`, or `'critical'` with
    the danger button). `changes`: the entities to refresh afterwards (the action's own by default).
  - `target`: one record (the record page, a table's row), several (a table's selected rows, all or nothing) or none
    (the module's toolbar).
- The definition describes it, the backend does it: each adapter has a handler per action (the in-memory one a
  function of the record and the params). The app runs it typed, not knowing where: `run(cancel, id, params)`.
- Possible only when both allow it: `when` (the business state, a function of the record, in the definition: the
  kit disables the button, an adapter that runs TypeScript checks it too) and the rights (the server's, with each
  record: `can: { cancel: true }`).
- The kit makes the button (disabled, with a tooltip, when not possible), the question or the form dialog, the
  spinner, the toast, the error as the dialog's note, and the refresh.
- Not in it: long actions with their progress, undo, a partial success for several records.
  ```ts
  const cancel = action(meeting, 'cancel', {
    params: fields({ reason: longText({ required: true }), notify: boolean({ default: true }) }),
    confirm: 'critical',
    when: (m) => m.status === 'planned',
  });
  ```

## The backend (decided)

- Ports and adapters: the kit knows only three ports, which `AppRoot` takes (`data`, `files`, `user`), besides
  picoui's `I18nAdapter`. An adapter is written once per backend, not per entity: it reads the definitions.
- The data provider (`DataProvider`), one generic interface for every entity, typed by the definitions:
  ```ts
  type DataProvider = {
    find<E extends AnyEntity>(entity: E, query: FindQuery<E>, signal?: AbortSignal): Promise<FindResult<E>>;
    get<E extends AnyEntity>(entity: E, id: string, signal?: AbortSignal): Promise<RecordOf<E>>;
    create<E extends AnyEntity>(entity: E, values: ValuesOf<E>): Promise<RecordOf<E>>;
    update<E extends AnyEntity>(entity: E, id: string, values: ValuesOf<E>, version: string): Promise<RecordOf<E>>;
    remove<E extends AnyEntity>(entity: E, ids: readonly string[]): Promise<void>;
    move<E extends AnyEntity>(entity: E, id: string, to: { before: string } | { after: string }): Promise<void>;
    run<A extends AnyAction>(action: A, ids: readonly string[], params: ParamsOf<A>): Promise<void>;
  };
  ```
  - A link is an entity to it (`find`, `create`, `update`, `remove` of memberships). Several ids: all or nothing.
  - `FindQuery<E>`: `where` (per field, by its type: a text `{ contains }`, `{ equals }` or `{ startsWith }`; a number,
    date or time `{ min, max }`, both inclusive; a choice or a relation `{ in: [...] }`; a boolean its value; any
    field `{ empty: true }`; and the entity's `filters` by name), `search` (a text in the searchable fields), `sort`
    (fields with their direction, in order) and `page` (`{ offset, limit }`). Only sortable and filterable fields are
    allowed, by the types.
  - `FindResult<E>`: `records`, `total` (every match, for the pager) and `can` (`{ create: boolean }`).
  - `RecordOf<E>`: the values with `id`, `version` (changes with each save: an update with an old one is a
    conflict) and `can` (the rights for this record: `edit`, `remove`, each action by name), the computed values
    included.
  - Errors: `DataError` with its `kind`: `notFound`, `forbidden`, `conflict` (changed by someone else: the kit offers
    to reload), `invalid` (messages per field path, each a text key with its values, shown on its field) and
    `unavailable` (the network, the server: the kit offers to retry). Its texts are keys of the kit or the app,
    translated by the adapter; another error is a bug, shown as a general error and reported.
- The files' port (`FileStore`): `upload(file, { signal, onProgress })` gives a `FileRef` (`id`, `name`, `type`,
  `size`, `uploadedBy`, `uploadedAt`) that is staged until the record that names it is saved, `discard(refs)` (a form
  canceled), `url(ref)` (download, preview). The upload's shape is picoui's file upload's `upload`.
- The current user's port (`UserProvider`): `current()` (`CurrentUser`: `id`, `name`, `email?`, `picture?`; `null`
  when signed out), `onChange(listener)`, `signOut?()`. The top bar's user and its menu come from it; the rights come
  with the records (`can`), never from the user's roles in the client.
- The kit's in-memory adapter (the demos, the tests) is one of them; XWiki's is a package of its own.
- Where an action runs and where a rule is enforced is the adapter's business; the app names the action in its
  definition.
- TanStack Query only inside the kit, never in its API: `AppRoot` makes the client, the kit's hooks give their own
  types (`useRecord`, `useList`, `useData`), its settings are the kit's own options, a test helper renders with the
  in-memory adapter. No `queryKey`, `useQuery` or `QueryClient` in an app.
- What depends on a change is refreshed by the kit, from the relations (a saved meeting: the meetings' queries and its
  board's); data outside the entities names the entities it depends on (`dependsOn`).

## The router (decided)

- The routes follow from the app's definition (its modules: an entity's list and record page, or a page of the app's
  own); the app writes no route table.
- TanStack Router inside the kit, never in its API: its routes made in code from the definition (no route files), its
  own typing unused (the types come from the definitions, so an app declares no `Register`).
- The URL is the hash (`#/meetings/m1`): it works on any server, XWiki's too.
- Links go to records, not to URLs, and are typed (`navigateTo(meeting, id)`, `<RecordLink to={meeting} id={id}>`);
  a click with a modifier opens a new tab like a link. `RecordLink`, and a `url`'s and an `email`'s value, are
  picoui's `Link`; the kit has no link look of its own.
- The crumbs from the relations; Back and Forward from the browser's history; a table's page, sort and filters in the
  query string; a question before leaving unsaved changes; a module's code loaded on its first visit.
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
  copied from it (the hash history, the icons).
- `src/main/`: `api/` (the public types, a file per topic), `dsl/` (the builders: fields, entities, links, actions,
  modules, `defineApp`), `data/` (`DataError`, the in-memory adapter, the queries on TanStack Query), `form/` (the
  form engine: the leaves with their Zod schemas, the core, `useForm`, `FormFields`, `useOpenForm`), `list/`
  (`EntityList`, the table's filters as a query), `record/` (`RecordPage`, the flows, the values' views), `app/`
  (`AppRoot`, `AppRouter`, `appElement`, the links), `shared/` (the model's lookups, the values' compare, the context),
  `texts/` (the kit's English texts, `useTexts`), `kit.css` (the block `app-kit`).
- An entity names another by a function typed `() => void` (`belongsTo(() => board)`), so TypeScript never infers
  one entity's type from the other's: entities that name each other type-check without annotations.
- The field builders infer only `required`, `multiple` and `zone`: the rest of the options stays contextually typed
  (`check`'s parameters).
- The values: `ValuesOf` the editable ones (no computed field), `NewValuesOf` what a new record needs (only the
  required fields without a default), `RecordOf` with `id`, `version`, `can` and `refs` (the titles of the records it
  names, for links and columns without a second load).
- `among` is the entity's (`entity(…, { among: { presenter: (values, { get }) => … } })`), not the field's: its
  function is typed by the entity's values.
- A field's `default` applies to a new record only (initial values without an `id`).
- The texts' keys: flat camelCase from the parts (`organization`, `organizationPlural`, `organizationAddressCity`,
  `meetingStatusPlanned`, `meetingCancel`); the kit's namespace `appKit`. Without a text: the key's words.
- `defineApp` checks the definition when the app starts (the title field, a count's field), and throws.
- `appElement({ root, hashPrefix })`: the app as a custom element (light DOM) for a page that registers it; with
  `hashPrefix` the routes live in memory, mirrored in the page's hash after it.
- Tests: Vitest in jsdom with picoui's setup (`src/test/setup.ts`), also for the types (`expectTypeOf`): the DSL, the
  in-memory adapter, the form engine, the whole app (`app/app.test.tsx`). `npm test` in the folder.

## Not yet

- The form fields of `files` and `list` (the file upload with the files' port, picoui's list field), a file entity's
  "Upload".
- Drag to reorder (`move`), actions in a record page's tabs, the user in the frame, a table's state in the query
  string, the question before leaving unsaved changes, modules loaded on their first visit.
- The kit's translations (`locales/`), the i18next adapter.

## Open

- Field types after the first version: money with its currency, rich text.
- The app's definition as an interface for AI: its entities, queries and actions as an assistant's tools (a chat in
  the app, or an MCP server), through the data provider (the server's rights), with `when`, `confirm` and the fields'
  checks as for a user. Needs texts an AI understands and a backend that talks to a model.
- Zod out of the form engine, once the field types give what it reads from Zod (required, limits, error codes,
  the values' conversion).
- Signing in (picoui's login with the user's port, or the backend's own page as XWiki's).
- The board manager and the file center onto this package, in place of the apps' kit.
- Published or copied into projects, once its API has settled.
- The XWiki adapter's package (`picoui-xwiki`: the adapter, the mapping of the entities to XWiki's pages and
  classes, an extension of its own with the endpoints) and where it lives; a proof of concept of server scripts in
  JavaScript (GraalJS) in XWiki.
