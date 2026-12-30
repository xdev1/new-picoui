# domain-spec

`domain-spec`: the business of an app described in TypeScript: its entities, its actions and its rules, the ports to its
backend, and adapters of these in memory, for demos and tests. No view and no look: `app-kit` makes the views of it, a
backend's adapter reads it.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- A workspace of the root, private (`"private": true`), never published under this name.
- `package.json`'s `exports` point to the source: it is read as it is, with no build.
- It imports nothing outside itself: no library, no picoui (`ChoiceTone` is a copy of picoui's `BadgeTone`). It loads on a
  server, too. A test checks it (`src/test/boundary.test.ts`).

## The two entries (decided)

- `domain-spec` (`src/main/index.ts`): what an app writes its business with (the fields, `entity`, `link`, `action`, the rules,
  `defineDomain`), the ports (`DataProvider`, `FileStore`), `DataError`, and `inMemoryProvider`, `seed`, `inMemoryFiles`.
- `domain-spec/reading` (`src/main/reading.ts`): what reads a domain needs, a backend's adapter or a kit of views: the
  relations to an entity, the field of a path, which fields are asked for, the values' compare. No app needs it.
- An app's business is one object, the domain:
  ```ts
  import { defineDomain, inMemoryProvider } from 'domain-spec';

  const domain = defineDomain({ entities: [board, meeting, person], rules });
  const data = inMemoryProvider(domain, { seed });
  ```
  - `entities`: those that a relation or a rule of these names are found by it.
  - It checks the entities (their names, the title field, a count's field), and throws.
- Not in it, as only the views need them (`app-kit`): the app's modules and texts, the saved filters, the current user.

## Entities (decided)

- The app describes its entities in a typed DSL in TypeScript, read at run time: no generated code, no YAML. The types
  of the records, the form values and the queries follow from it.
- It describes facts about the business, not the look: the fields and their types, the relations (with what a delete
  does), the computed values (a count), the actions besides New, Edit and Delete (when they are possible, whether they
  ask first), and the record's title field (its links, crumbs and questions). A field's type decides its form field,
  its column, its filter and its sort.
- Not in it: layouts and colors (a component of the app's replaces the standard one),
  rights (the server sends what a record allows), business logic (the backend's), texts (a file per language whose keys
  are checked against the description).
- What else an entity can say (in use: `../board-manager-next/src/main/domain/entities.ts`):
  - `computed(field)`: a value of any field type that is computed, read only, sortable and filterable (a board's
    chair as a link, a person's boards, the minutes' state as a choice); its function is one of the app's rules.
  - `order: '<parent field>'`: an order of its own within its parent (a position the adapter keeps),
    changed by dragging in its tab (`app-kit`'s "Records with an order").
  - `file: true`: a record that is a file: its `name` and its `file` (a `FileRef` of the files' port), and read from
    it its type (the name's extension), its size, who uploaded it and when; the entity itself only names its relations.
    "Upload" of several in place of "New", "Download" (also by a double click), "Edit" renames.
  - `filters`: filters besides the fields (`attendee`: the meetings of a person's boards), each with its function
    among the app's rules; `listOf(entity, query)` makes one a record page's tab.
  - `search`: the fields a search looks in, in place of the texts; a relation by its title.
  - `choice`'s `label`: a function for a value's label, where the app's texts are not its source (a country's name by
    `Intl`). A number's `format`: `bytes`, `minutes` or `{ currency: 'EUR' }` (one currency per field; its form field's
    label names it). A long text's `rows`.
  - `onlyIf(condition, field)`: a field that is only asked for while a condition on the other values holds
    (`onlyIf((values) => values['status'] === 'cancelled', longText({ required: true }))`). Else it is in no form and on
    no page, is not checked, and is saved as empty (also by the adapter); its `required` counts only while it is asked
    for, so its type is optional.
    - A condition reads the fields before its own as they are by then, and the start values the form does not show.
    - What was typed stays while the form is open, so choosing back brings it back.
    - Within a group and a list's items too. A form of the app's own decides by itself what it shows.
  - `belongsTo`'s `among`: its choice of records limited by the record's own values, a query of the other entity
    (`(values, { get }) => ({ boards: [...] })`: `get` loads a record while the form is filled in).
  - `choice`'s `tones`: a badge per value (picoui's badge tones) in the column and on the record page. A choice sorts
    by the order of its values.
  - A field's `unique` (checked by the backend, shown on the field); a link's `sort` (its tabs' order).
  - "New" in a `hasMany` tab sets the parent, and its form leaves that field out.

## Fields (decided)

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
  its mode), `files` (`FileUpload`: `FileRef`s, `max` of them).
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
  - How it is stored is the adapter's business (a nested object, columns of their own, an XWiki object).
  - Not in it: rules between its fields (a `check` of the group, later), the group as one compact field.
- Lists of sub-records: `list(fields, { min, max })`, the items any `fields({ … })`, without ids of their own (the
  kit keys them internally): parts of the record (an aggregate), edited in its form and saved with it, all or nothing.
  Parts edited on their own, or more than about a hundred, are an entity of their own (`hasMany`).
  - A record that an item's relation points to is not deleted (`restrict`), whatever its `onDelete`; the same for a
    relation in a group.
  - Not in it: lists in a list's items, another order of the items, totals in the client, filters by the items.
- Relations of many to many: `link(name, { between, fields?, show? })`, the link a small entity of its own between
  two (a board's members with their role and since when: the link's data, neither the board's nor the person's).
  - Two records are linked once at most. No module, page or list of its own: it shows on both records.
  - A deleted record takes its links with it, always.
  - Not in it: links of more than two entities, a history of links beyond plain fields (`since`, `until`).
  ```ts
  const membership = link('membership', {
    between: { board: () => board, person: () => person },
    fields: { role: choice(['chair', 'member', 'guest'], { required: true }), since: date() },
  });
  ```

## The types (decided)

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

## Actions (decided)

- What is done besides New, Edit and Delete, with a meaning of the business (cancel a meeting, approve the minutes):
  `action(entity, name, { params?, confirm?, when?, changes?, target? })`.
  - `params`: any `fields({ … })`, asked in a form dialog. `confirm`: a question first (`true`, or `'critical'` with
    the danger button). `changes`: the entities to refresh afterwards (the action's own by default).
  - `target`: one record (the record page, a table's row), several (a table's selected rows, all or nothing) or none
    (the module's toolbar).
- The definition describes it and says what it does (`run`, a function of the record, the params and the records:
  see "The rules"); the backend's adapter carries it out. The app runs it typed, not knowing where:
  `run(cancel, id, params)`.
- Possible only when both allow it: `when` (the business state, a function of the record, in the definition: the
  kit disables the button, an adapter that runs TypeScript checks it too) and the rights (the server's, with each
  record: `can: { cancel: true }`).
- Not in it: long actions with their progress, undo, a partial success for several records.
  ```ts
  const cancel = action(meeting, 'cancel', {
    params: fields({ reason: longText({ required: true }), notify: boolean({ default: true }) }),
    confirm: 'critical',
    when: (m) => m.status === 'planned',
    run: () => ({ status: 'cancelled' }),
  });
  ```

## The rules (decided)

- An app's rules are part of its domain, written once, in TypeScript, neutral to the backend: an app has no code
  of an adapter. What a computed field is, whether a record matches a filter, what an action does.
  - `action(…, { run })`: `(record, params, records) => changes`: the record's changed values (or nothing), or changes
    through `records`.
  - `defineDomain({ entities, rules })`: `computedValues(entity, { field: (record, records) => value })` and
    `entityFilters(entity, { filter: (record, value, records) => boolean })`. Not options of `entity()`: they read
    other entities, and entities that read each other in their own initializers do not type-check without annotations.
  - `onSave(entity, (record, before, records) => changes)`, among them too: what saving a record brings along (a new
    meeting's first agenda items). Called after a create (`before`: `undefined`), an update, and
    for a record that loses a relation because the other one is deleted (`onDelete: 'clear'`); it gives the record's
    further changes, or changes others through `records`.
  - `checkSave(entity, (record, before, records) => messages)`: whether a new or changed record may be saved, where a
    field's own `check` is not enough because it depends on other records. Nothing, or messages by field path (text keys of
    the app's, or texts), or one text for the whole record.
  - `allowChanges(entity, { edit?, remove? })`: whether a record's state allows "Edit" and "Delete", each a function of
    the record and the records. The answer is in the record's `can`, so the views show it like a missing right.
  - `onRemove(entity, (record, records) => …)`: what deleting a record brings along, also for one that goes with another
    (`cascade`).
  - A rule may refuse by throwing a `DataError`. A change with all its rules is made as a whole or not at all.
  ```ts
  const domain = defineDomain({
    entities: [board, membership, person],
    rules: [
      computedValues(board, {
        chair: (record, records) =>
          records.all(membership).find((each) => each.board === record.id && each.role === 'chair')?.person,
      }),
    ],
  });
  ```
- `records` (`RecordStore`: `all`, `get`, `insert`, `patch`, `remove`, `move`): the records as a rule reads and changes
  them, given by the adapter of the backend the app runs on. `remove` does what the relations say (`onDelete`); what a
  rule or an action changes is not checked, needs no right and calls no rule.
- Each adapter decides how it carries a rule out (calling the function, or its own way to the same result). The
  in-memory adapter calls them; a filter or an action without its function throws when it is used.

## The backend (decided)

- "The kit" in this file is what makes the views of the domain, `app-kit`.
- An adapter is written once per backend, not per entity: it reads the definitions.
- The data provider (`DataProvider`), one generic interface for every entity, typed by the definitions:
  ```ts
  type DataProvider = {
    find<E extends AnyEntity>(entity: E, query: FindQuery<E>, signal?: AbortSignal): Promise<FindResult<E>>;
    get<E extends AnyEntity>(entity: E, id: string, signal?: AbortSignal): Promise<RecordOf<E>>;
    create<E extends AnyEntity>(entity: E, values: ValuesOf<E>): Promise<RecordOf<E>>;
    update<E extends AnyEntity>(entity: E, id: string, values: ValuesOf<E>, version: string): Promise<RecordOf<E>>;
    remove<E extends AnyEntity>(entity: E, ids: readonly string[]): Promise<void>;
    move<E extends AnyEntity>(entity: E, id: string, to: MovePosition): Promise<void>;
    run<A extends AnyAction>(action: A, ids: readonly string[], params: ParamsOf<A>): Promise<void>;
  };
  ```
  - `MovePosition`: `{ before }` or `{ after }` another record of the same parent, with the `values` the record gets
    there (its group), or these alone.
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
  - The adapter enforces the rights it gives (`can`) and the rules: a refused change is `forbidden` or `invalid`.
- The files' port (`FileStore`): `upload(file, { signal, onProgress })` gives a `FileRef` (`id`, `name`, `type`,
  `size`, `uploadedBy`, `uploadedAt`) that is staged until the record that names it is saved, `discard(refs)` (a form
  canceled), `url(ref)` (download, preview). The upload's shape is picoui's file upload's `upload`.
- Where an action runs and where a rule is enforced is the adapter's business; what the rule is, the definition
  says (see "The rules").
- The adapters for the demos and the tests: `inMemoryProvider`, `inMemoryFiles`; XWiki's is a package of its own.

## The code (decided)

- `src/main/`: `api/` (the public types, a file per topic), `dsl/` (the builders: fields, entities, links, actions, rules,
  `defineDomain`), `data/` (`DataError`, the adapters in memory), `shared/` (what reads a domain).
- Tests: Vitest in plain Node, also for the types (`expectTypeOf`): the DSL, the adapter in memory. `npm test` in the folder.
  `src/test/model.ts` is a domain that `app-kit`'s tests use too.

## Open

- Field types after the first version: money with a currency per record, rich text.
- The app's definition as an interface for AI: its entities, queries and actions as an assistant's tools (a chat in
  the app, or an MCP server), through the data provider (the server's rights), with `when`, `confirm` and the fields'
  checks as for a user. Needs texts an AI understands and a backend that talks to a model.
- The XWiki adapter's package (`picoui-xwiki`: the adapter, the mapping of the entities to XWiki's pages and
  classes, an extension of its own with the endpoints) and where it lives; a proof of concept of server scripts in
  JavaScript (GraalJS) in XWiki.
