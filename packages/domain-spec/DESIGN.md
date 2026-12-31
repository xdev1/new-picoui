# domain-spec: the design

First the decisions, then the board manager written with them, then what writing it showed. The code's layout is in `AGENTS.md`.

## Who reads it

- Three words, one thing each:
  - The engine: the TypeScript that decides. It checks the rights and the values, runs the rules and the handlers, works the
    computed values out, and reads and writes through a store. A library, not a machine.
  - The store: where the rows and the files are kept. It decides nothing.
  - A backend: an engine on a store, somewhere; what the views talk to.
- So everything both read, and everything a list is sorted or filtered by, can run on a database.
- An app's description fits several backends, and the views do not know which one answers: a Node server with PostgreSQL,
  Supabase, a backend in PHP, XWiki, and others. Two ways to be one:
  - A store for the engine (`Store`, `FileStore`; see "The engine"): only where the rows and the files are kept is the
    backend's.
  - A server of its own, in any language, that answers the calls as JSON (see "Between the views and the backend").
- The engine is TypeScript, and runs wherever that does: in a browser, in Node, in a function of a cloud. For a server in
  another language:
  - The entities, the formulas of other records, the filters and the choices are data, which it reads.
  - The rules, the handlers and the access are written once, in its language: the views never run them. A backend in memory for
    demos and tests needs them in TypeScript too.
  - The functions both sides need (`checks`, a field's `check`, `when`, `derived`) depend on the record's values alone: no other
    data, no call, no clock. So they run anywhere, or are easily written again, with test cases both have to pass.
- What the engine never needs is not in it: a choice's colors (`tones`) and its values' labels, a long text's `rows`, how a list is
  shown, what a record is called. These are the views'. A unit stays (`format: 'minutes'`):
  it says what the number means.
- Built without a library. Outwards a type may offer Standard Schema.

| Part                                                                            | Read by               |
| ------------------------------------------------------------------------------- | --------------------- |
| ids, value types, entities, checks, formulas, search, filters, choices, actions | the views, the engine |
| rules, handlers, access                                                         | the engine only       |

## Values

- An id is a type of its own, made before its entity: `const BoardId = id('board')`. A meeting's id where a board's is
  expected is a type error.
- A value type has a name and is branded: `const Percent = valueType('percent', number({ min: 0, max: 100 }))`. Its check and
  its unit are said once. A plain field (`text()`) stays a `string`.
  - One over a choice is not branded: its values are a type already, so `role: 'chair'`.
- The type of an id or a value type is taken from it, under the same name: `type BoardId = ValueOf<typeof BoardId>`.
- Both have `of` and `parse`:
  - `Percent.of(50)`: a value of the own code (rules, test data). A wrong one throws.
  - `Percent.parse(input)`: a value from outside (`unknown`). It gives the value or the error.
- Every type has one JSON form: dates and times as ISO texts, a value type as its base type, an empty field left out.
  `toJson(entity, record)` and `fromJson(entity, input)`, which checks everything and gives the messages by field.
- A check of one value is at its field or its type; one of several fields is a named check, beside
  the entity (`check(meeting, 'endAfterStart', ['start', 'end'], ({ start, end }) => …)`):
  - It runs only when all its fields have a value. Its message is at the last one.
  - Its name is the key of its text, and the error's code from the engine.
- A field's own checks have names too: `number({ check: { notEven: (value) => value % 2 === 0 } })`. The name is the code
  where the test gives `false`; the first that fails is told.
- The codes a rule or a handler refuses with are the domain's `errors`: `defineDomain({ …, errors: ['boardBusy'] })`. `reject`
  takes only those; another one is a type error.
- `domain.codes` has every code: the built-in ones, the checks' names, the `errors`. So a kit of views can check that each has
  a text. A check or an error named like a built-in code, and an error named like a check or twice, throw in `defineDomain`.
- Every field takes `readOnly` and `restricted`, also a `group`, a `list` and a `oneOf`; `required` where it can be empty
  (not a boolean, a group, a list or a state). A list's limits are `minItems` and `maxItems`.
- A field's data is one of a union by its `kind`: only a relation has a `target`, only a choice its `values`. Several values
  (`multiple`) are a choice's and a relation's, so also a value type's over a choice, and of no other.
- The codes of the built-in checks: `required`, `type`, `choice`, `email`, `url`, `minLength`, `maxLength`, `min`, `max`, `minItems`,
  `maxItems`. One message per field, the first. `step` is no rule, only how a form counts.

## No value

- A field without a value is `undefined`; there is no `null`. JavaScript gives `undefined` itself for whatever is missing
  (`related.board?.name`, `find()`), so a second word for it would only add one. JSON knows only `null`: the adapter translates.
- A field that is not `required` may be empty, and its type says so (`location?: string`). A `default` is a new record's start
  value, no promise that there is one.
- A change names the fields it changes, like Kotlin's `copy()`:

|                       | `create`                   | `update`       |
| --------------------- | -------------------------- | -------------- |
| not named             | the default, else empty    | stays as it is |
| `location: undefined` | empty, also with a default | becomes empty  |

- `undefined` for a `required` field is a type error (with TypeScript's `exactOptionalPropertyTypes`, which is on here), and so is
  any value for a computed one. The engine refuses both too.
- A `readOnly` field is the engine's to set: a user's `create` and `update` with one are a type error, a rule's and a seed's
  are not. The engine refuses a user's change of it; the value it has may be named again.

## States

- What a record has only in a certain state belongs to that state, not beside it as a field that is empty otherwise:
  ```ts
  status: oneOf({
    planned: {},
    held: { minutes: choice(['draft', 'approved'], { required: true }) },
    cancelled: { reason: longText({ required: true }) },
  }, { default: 'planned' }),
  ```
  So a planned meeting with minutes, or a cancelled one without a reason, cannot be written down.
- Its value has the state's name in `is`, and that state's fields: `{ is: 'held', minutes: 'draft' }`. A field is read once the
  state is asked for (`status.is === 'held' && status.minutes`); a `switch` over `is` that misses a state is a type error where it
  has to give a value.
- A change sets the state as a whole, with all its fields. Only a state that needs no values can be the default.
- A condition is the state's name (`where: { status: 'held' }`), one on a state's field a path
  (`'status.minutes': 'draft'`), which finds only records in that state.
  - `{ empty: true }` too: those in that state whose field is empty, not the records in another one.
  - Two states with a field of the same name: the path finds both, `status: 'held'` beside it only the one.
  - A sort by such a path takes the records in another state as empty.
- A form shows the state, and below it only the fields of the chosen one.
  - What was typed in another state stays while the form is open, so choosing back brings it back. Only the chosen state is
    checked and saved.
  - While the user types, every field may be empty. What the form saves has the type above: a cancelled meeting has its reason.
  - A form of the app's own names a field by its state, `field.status.cancelled.reason`, and the choice itself by `field.status.is`.
    So `is` is no name for a state or for a field in one.
  - A `readOnly` state (the meeting's) is in no form: only the actions change it.
- A database with tables stores it in the record's own table: a column for the state's name, and one for each field of a state, named
  by both (`status`, `status_held_minutes`, `status_cancelled_reason`), empty in every other state.
  - So a filter and a sort are those of a plain column. A path that two states have reads both columns.
  - A `CHECK` made from the description says which columns each state fills, so the database itself refuses a cancelled meeting
    without a reason, whoever writes it:
    ```sql
    check (
      case status
        when 'planned'   then status_held_minutes is null     and status_cancelled_reason is null
        when 'held'      then status_held_minutes is not null and status_cancelled_reason is null
        when 'cancelled' then status_held_minutes is null     and status_cancelled_reason is not null
        else false
      end
    )
    ```
    A field that is not `required` may be empty in its own state too.
- Where no state has fields of its own, a `choice` is enough.

## Entities and relations

- `entity(BoardId, { fields, order, sort })`. A relation names the other one's id: `belongsTo(BoardId)`.
  - `order`: its records have an order of their own among those of the same parent, the relation named. `sort`: the fields
    they are sorted by where nothing else is said. A `link` takes both too.
- A relation is said once, where the id is kept. The other direction is a query; `defineDomain` knows who points to whom.
- Many to many is always a `link`, an entity of its own: a pair is there once, and removing it removes only the assignment.
- A part that is only saved with the whole is a `list` (an invoice's lines). What is changed, linked or allowed on its own is
  an entity.
- No field is named `id`, `version`, `hidden`, `related` or `can`: a record has these itself.
- An entity has no title: what a record is called is the views' matter, and is said at each place (see "In `app-kit`").

## Files

- A file is a field like any other: `file: file({ required: true })`. So an entity may have several (`contract`, `invoice`), and none
  is a file itself.
- Its value is read like a group's: `name`, `type`, `size`, `uploadedAt`, `uploadedBy`. A table and a form name them by a path
  (`'file.name'`, `<field.file.name label={t('name')} />`).
  - Only `name` can be changed (to rename it), the others are the engine's.
- That "New" uploads several files at once, a record each, does not follow from the entity: the app says it in `onNew`, by an
  `UploadForm` in a dialog (see "In `app-kit`").

## The model and what is beside it

- `defineModel([board, meeting, …])` collects the entities. Only it knows which entity an id belongs to, so what is said about
  the entities is written with the model's builders, once in an app:
  `const { formulas, search, filter, choicesOf, check, action } = domainFor(model)`. Each throws for an entity that is not the
  model's.
- Each of these is a function that gives a value, and registers nothing. `defineDomain` gets them all, so what an app has is seen in
  one place.
- A path (`'board.name'`, `'address.city'`, `'status.minutes'`) is a field of the record, also one within a group or a state, as
  deep as they nest, or such a field of a related record: one relation, not a chain of them. The compiler checks it and
  knows its value's type.

## What a query brings along

- A relation's value is the id. What a query needs of the related records it says: `include: { customer: ['name'] }`. They are in
  `related`, with exactly these fields: `invoice.customer` stays the id, `invoice.related.customer?.name` is the name.
- A sort and a condition take a path: `sort: 'customer.name'`, `where: { 'customer.name': { contains: 'x' } }`.
  - Several: a list, the first one first; an entry that names its direction is an object:
    `sort: ['board.name', { by: 'start', direction: 'desc' }]`. An entity's own `sort` likewise.
- `{ not: 'cancelled' }`: every other value, and none at all. So `'status.minutes': { not: 'approved' }` finds the planned meetings too,
  which have no minutes. Of several values none is this one.
- A value is asked one way at a time (`{ not, in }` together is a type error); only `min` and `max` go together.
- Conditions are combined by `and(…)`, `or(…)` and `not(…)`, as deep as needed; an object of several is an `and`. A typo
  within is an error at its place:
  ```ts
  where: or({ status: 'planned' }, { 'status.minutes': 'draft' });
  ```
- `today` is the business's day as a limit of a day or a time: `start: { min: today }` is from today on, `{ max: today }`
  until today. It is known only when the condition is asked, so a formula and a saved filter keep it.
- `search(person, ['name', 'email', 'organization.name'])`: the fields a typed text is looked for in.

### In `app-kit`

A table and a form are a component each. They take the entity from the domain, as `domain.entities.meeting` also knows the fields of
the records its relations point to; `meeting` alone knows only their ids.

```tsx
import { DataRoot, EntityForm, EntityTable, FormTab, FormTabs } from 'app-kit';

const { meeting } = domain.entities;

<DataRoot data={data}>
  <AppRoot i18n={i18n}>
    <App />
  </AppRoot>
</DataRoot>

<EntityTable
  entity={meeting}
  columns={{
    start: t('start'),
    title: t('title'),
    'board.name': t('board'),
  }}
  onOpen={(meeting) => navigate(`/meetings/${meeting.id}`)}
  onNew={() => navigate('/meetings/new')}
/>

<EntityForm
  entity={meeting}
  id={id}
  title={(meeting) => meeting ? meeting.title : 'New meeting'}
  remove={{ onDone: () => navigate('/meetings') }}
>
  {(field) => (
    <FormTabs>
      <FormTab name="general" label={t('general')}>
        <FormSection heading={t('meeting')}>
          <field.title label={t('title')} />
          <field.board label={t('board')} show="name" />
        </FormSection>
        <FormSection heading={t('schedule')}>
          <field.start label={t('start')} />
        </FormSection>
      </FormTab>
      <FormTab name="agenda" label={t('agenda')} modes={['view']}>
        <AgendaTable meeting={id} />
      </FormTab>
    </FormTabs>
  )}
</EntityForm>
```

- Where the data is loaded from and saved to, a provider around the app says, once: `<DataRoot data={data}>`. It does nothing else:
  the menu, the router and the pages are the app's.
  - It is around picoui's `AppRoot`, not in it: the `AppRoot` renders the dialogs' contents, which have forms too.
  - After each change everything that is shown is loaded again: a rule may have changed any record, so nothing says what depends on what.
  - For views of the app's own: `useList(meeting, { where, sort })` and `useRecord(meeting, id, include)` follow the records,
    `useData<typeof data>()` changes them, `useErrorText()` says why a change was refused.
- The path is the app's, by `<RouterRoot prefix="…">` around the `AppRoot` too: `useRouter()` gives it in parts (`['meetings', 'm1']`) and
  `navigate`, `back`, `forward`, and `<PathLink to="/boards/b1">` leads to one. Which page a path shows is a component of the app's, in picoui's `AppFrame`: no list of routes.
  A form with changes asks before its path is left.
- `EntityForm` shows a record and lets the user change it, with the same fields. It has the buttons, and changes between the two by
  itself: "Edit" and "Delete" while it shows, "Cancel" and "Save" while it is edited. Without an `id` it starts with editing, and
  creates a record.
  - The buttons and the title are in its head, which stays while the content scrolls. In a dialog the buttons are at the bottom, as in
    every dialog of picoui.
  - "Edit" and "Delete" show only when the record's rights allow it.
  - `mode` only for an app that decides it itself: `mode="view"` shows the record, without "Edit".
- `title` is a function of the record, which is not there yet while one is created. It is the heading, and the name in the
  question before it is deleted ("Delete “Budget 2027”?").
- "Delete" is there only with `remove`, as only the app knows where to go afterwards (`onDone`). `question` replaces the text of the
  question. What the engine refuses shows in the form.
- Its content is JSX, with a component per field of the entity: a text while the form shows, the fitting field while it is edited.
  Between them is whatever the app wants. There is no second way, as a list of names.
  - `label` is the text itself, `t` the app's own translation: no key is made of names.
  - A relation says by `show` which field of the other record is seen, also in its choice; saved is the id. There is no name of an
    entity that counts everywhere.
  - A choice says what its values are called (`labels`: a record of them, or a function), as no key is made for them; with
    `tones` they are badges. A state likewise; its own fields are `field.status.cancelled.reason`.
  - `renderValue` shows the value in the app's own way while it is not edited.
  - `render` for a field of the app's own: `<field.duration label={t('duration')} render={(bind) => <Slider bind={bind} />} />`.
- `FormTab`'s `modes`: when the tab is there (`create`, `view`, `edit`), always without it. With one tab left, only its content shows.
  When the shown tab goes, the first one shows.
  - `name` is the tab's part of the URL (`/meetings/m1/agenda`), so a link leads to it. Not the label, which is translated.
  - "Save" saves all tabs. A field that is wrong in another tab: the form shows that tab.
  - A tab may have forms of its own, and HTML allows no form in a form. So there is no `<form>` around the content: it is an empty
    one beside it, which the fields name by its id (`form="…"`).
- A table's `columns` name each field with its heading, in their order. A field of a related record is named by a path, as in a
  query, so `app-kit` knows what to `include`. In place of the heading, an object with it and a function that shows the cell; the column
  keeps the field's sort. What else that function reads of a related record is in `include`:
  ```tsx
  'customer.name': {
    label: t('customer'),
    include: { customer: ['city'] },
    render: ({ related }) => <CustomerName {...related.customer} />,
  },
  ```
  A choice's column has `labels` too.
- `include`: what the functions of a form or a table (`title`, `actions`, `detail`) read of related records.
- `fixed`: the values a new record gets and the form does not ask for (`{ meeting: id }`).
- `actions` of a form is a function of the record that gives JSX: `(meeting) => meeting.can.cancel && <Button …>`. An action without
  parameters is run by `data.run(markHeld, id)`; the parameters of one are a form in a dialog:
  ```tsx
  dialogs.form({
    title: t('cancelMeeting'),
    content: <ActionForm action={cancel} id={id}>{(field) => <field.reason label={t('reason')} />}</ActionForm>,
  });
  ```
- Several files at once, a record each, are a form in a dialog too. `save` makes the record of one; a refused one ends it, and the
  next try saves those that are missing. What no record took is discarded with the dialog:
  ```tsx
  dialogs.form({
    title: t('uploadDocuments'),
    content: <UploadForm label={t('documents')} save={(file) => data.create(document, { meeting, file })} />,
  });
  ```
- A table opens nothing itself: a double click on a row calls `onOpen` with its record, the button "New" calls `onNew`. The button is
  there only with `onNew`, and only when the user may create a record.
- `ListCard`: an entity's first records in a card, for a start page, with their number in all. `where`, `sort` and `limit` say which;
  `start`, `title`, `subtitle` and `end` are functions of the record that give any content, `heading`, `help` and `empty` texts:
  ```tsx
  <ListCard
    entity={meeting}
    heading={t('nextMeetings')}
    where={{ status: 'planned', start: { min: today } }}
    sort="start"
    include={{ board: ['name'] }}
    title={({ id, title }) => <PathLink to={`/meetings/${id}`}>{title}</PathLink>}
    subtitle={({ related }) => related.board?.name}
  />;
  ```
- `savedFilters`: the user names filters and sets them again. `useSavedFilters('board-manager-next:meetings')` keeps them in the browser.
- `removable`: rows can be selected, and "Delete" removes them after a question. Editing is the form's.
  - In an ordered list only while the user may delete one of the rows; the handles to move them only while they may
    change one.
  - The app says what goes with them, as only it has the words: `question` gets the records that go, and what it counts is a computed
    field of them. It is the form's `question`, for several records:
    `removable={{ question: (boards) => texts.deleteBoards(boards) }}`.

## Computed fields

- The entity says only a computed field's type: `chair: computed(belongsTo(PersonId))`. Its formula is beside the entity, in
  `formulas(board, { chair: … })`. A computed field without a formula, one of another type, and an entity whose formulas
  `defineDomain` does not get are type errors.
  - A value that is always there says so, a count or a sum: `computed(number({ required: true }))`.
  - Not in the entity: a person's boards are read from the memberships, a membership's organization from the person.
    Entities that read each other in their own initializers do not type-check (TS7022).
- The formulas:
  - Of other records, described and not programmed: `count`, `sum`, `min`, `max`, `first`, `collect`. A database can compute
    them, so a list can be sorted and filtered by them.
  - `first`, `min` and `max` may find none, and the record `through` goes to may be missing: so they are not for a computed field
    that is `required`.
  - `through('person.organization')`: the value of a related record, a path.
  - `derived((record) => …)`: a function of the record itself. It runs everywhere, also while a form is filled in. No list
    is sorted or filtered by it.
  - `provided()`: the engine computes it in its own way.
- "Today" is the business's: `defineDomain({ timeZone: 'Europe/Berlin' })`, and `domain.today()` in the engine, in the rules and in
  the views. So everybody sees the same next meeting, and a test sets the day (by `Temporal.Now.plainDateISO`). `today` in a condition is
  that day (see "What a query brings along").
  - A time zone per customer: later, given by the engine.

## Rules, actions, access

- Rules (`onCreate`, `onSave`, `onRemove`) are functions within the transaction: all of a change is saved, or nothing. `tx` has
  the data provider's functions. `reject('start', 'boardBusy')` refuses, with a message at the field.
- A change through `tx` is checked and calls the rules of what it changes, like any other. Two things differ: it needs no right
  (it acts for the system), and it may set `readOnly` fields.
  - Rules that call each other without end: a fixed limit, at which the transaction ends with an error that names them.
- `beforeSave(meeting, ({ id, values, before, user, tx, reject }) => changes)` runs before the checks and the write, for a new
  record (`before` is `undefined`) and a changed one. The changes it gives are part of the same write: one version, `onSave`
  once. They may be `readOnly` fields, and are checked like any value.
  - Its `values` are not checked yet, so each may be missing.
  - What follows a change (other records) stays with `onCreate`, `onSave` and `onRemove`.
- A day's default may be `today`: `since: date({ readOnly: true, default: today })`. It is data, so the views know it too; a
  function as a default would not be.
- An action is described for both (`params`, `result`, `when`) and carried out by a handler in the engine. An action without a
  handler is a type error. Whether the views ask first is `app-kit`'s.
  - `result`: fields like `params`; what the handler gives back, checked, and what `run` gives:
    `action(meeting, 'duplicate', { result: { copy: belongsTo(MeetingId, { required: true }) } })`. A handler that gives
    another one is a type error.
  - `on: 'entity'`: an action of the entity as a whole (an import), `run(importMeetings, params)`. It has no record and no
    `when`.
  - Several records in one step: `run(cancel, [m1, m2], params)`. The handler is called for each in its turn, in one
    transaction: all of them or none. The result is a list.
- Access is a condition per entity and operation: `true`, `false`, or a `where`, which goes into the query. So pages and totals
  are right. What is not allowed is forbidden. Each record comes with `can`; the views know no roles.
  - It may ask for other records: `exists(membership, { board: own('board'), person: user.id })`, `own` a field of the record
    that is asked for. So the user is who they are, and brings no lists of what they belong to.
  - `{ as: 'meeting' }`: the rights of the record a relation names. Who may read the meeting may read its items; who may change it
    may create, change and delete them. A single right can be another one (`{ as: 'meeting', actions: { … } }`).
  - `include`, a search and a sort by a path follow the related record's rights: one the user may not read is not in `related`,
    its id stays.
  - `openFields: ['name']`: fields everybody sees, also of a record they may not read otherwise. So a person's name shows
    everywhere, the rest does not.
  - `fields: { name: { write } }`: a field that fewer may change than the record.
  - `write` is the answer for every change. `create`, `update` (also a move) and `remove` each take its place for their part:
    `{ read, write: ofChairedBoards, remove: ({ user }) => user.isAdmin }`.
  - Who may not read a record may not change it. A change needs the right before and after it: nobody moves a record to where they
    may not write.
  - An action nobody named in the rights is forbidden; with `as` it follows the right to change the other record (`update`),
    as creating and deleting do.
- `can` of a record: `update`, `remove`, `locked` (the fields the user may not change) and each of its actions by its name (the
  right and its `when`).
- `can` of a list: `create`, and each action of the entity as a whole, for records like those the query asks for:
  - The values its `where` fixes by plain equality (at its top and inside `and`) are the new record's; `or`, `not` and a named
    filter fix nothing.
  - What is not fixed counts for the user. The change itself is checked again.
- The engine's builders are the domain's, for the app's own type of a user:
  `const { allow, handle, onCreate, onSave, onRemove, provide } = engineFor<typeof domain, User>()` (and `beforeSave`), once in an app.
  `defineEngine` checks that all of them are for the same one.
- A rule and a handler get the `user` who asked for the change, also in what it brings along (`approvedBy: user?.id`). `undefined`:
  the engine's own code. It is only to be noted: `tx` still needs no right.
- Computed values are the same for everybody. Only `derived` is computed from what the user sees. The named filters and the
  choices count every record, also one the user may not read.

## Restricted fields

A field that not everybody who reads the record may see says so itself. Who may see it, the engine's access says.

```ts
const employee = entity(EmployeeId, {
  fields: {
    name: text({ required: true }),
    salary: number({ required: true, restricted: true }),
  },
});

allow(employee, {
  read: () => true,
  write: ({ user }) => user.isHr,
  fields: { salary: { read: ({ user }) => user.isHr || { id: user.id } } },
});
```

- In a view its value is `number | undefined`, although it is `required`: the compiler asks for the case that it is not there. The
  same in an action's `when` and in a `derived` formula, as these run in the views too.
- `required` is about saving: `create` needs it, and it cannot be emptied.
- The record's `hidden` names the restricted fields this user may not see, so hidden is not taken for empty.
- The engine's own code (rules, handlers, `tx`) sees everything: there `salary` is a `number`.
- Without a `read` for it nobody sees it. A `read` for a field that is not `restricted` is a type error, so no field is missing
  without the views knowing.
- A computed field of a restricted one (`sum`, `min`, `max`, `first`, `collect`, `through`) must be `restricted` too, else it is a type
  error: a department's sum of salaries does not give them away by accident. `derived` needs no mark: it is computed from what
  the user sees.
- A filter by it finds only the records whose value the user may see, a sort takes the others as empty: nobody finds a value out
  by trying.

## The engine

- An entry of its own, `domain-spec/engine`: the views import nothing of it.
- `defineEngine({ domain, access, handlers, rules, provided, userId })`. `userId(user)`: what the engine notes a user by (a file's
  `uploadedBy`); only an app with files needs it.
- `connect(engine, { store, files })` runs it on a store: `dataFor(user)` is what a user reads and changes, `transaction(run)` a
  change by the engine's own code.
  ```ts
  const backend = connect(engine, { store: postgresStore(pool, domain.model), files: s3Files(bucket) });
  ```
  - A rule has its `tx`, never `dataFor`: with a store whose transactions run one after the other that would wait for the rule itself.
- `inMemory(engine, { seed })` is the same on a store in memory (`memoryStore(model)`, `memoryFiles()`), for demos and tests.
  - `seed(entity, records)`: the first records, with ids of their own. They may set read-only fields and call no rules, and are checked
    before anything else is done: wrong ones are told by whatever is asked first.
- The store (`Store`) only keeps the records. The rights, the rules, the checks and the computed values are worked out by the
  engine, the same on every store.
  - `read(run)`: the rows as they are at one moment, for one request. `transaction(run)`: a change kept as a whole, or not at all
    if `run` throws; how it is kept apart from others is the store's.
  - In both: `get(entity, id)`, `rows(entity, query)`, `count(entity, query)`. A transaction also has `put(entity, row)` and
    `delete(entity, id)`.
  - A row: `id`, `version`, `position` (its place under its parent) and `values`, the stored fields as JSON as on the wire. The
    ids and the versions are made by the engine, the conflict of two changes is its check.
  - A stored query (`StoredQuery`) is the part of a query the store answers itself, exactly: `where` (the conditions' tagged form,
    over stored fields of the entity and its `id`, the values as JSON), `sort` (an empty value last, what is equal by `position`, then
    as first put) and `page`.
    - Stored: a text, a number, a choice, a relation, a boolean, a day, and a time whose texts are in its order (not one with a
      zone). Not: a computed field, another record's, a group, a list, a state, a filter of the entity, the search, a field the
      user may not see, a time against `today`.
    - Of a query's conditions the store gets those it answers (of an `and`, its parts), and the engine asks the rest of each
      record it gives. Only a query that is all the store's, with its sort and the user's right to read, is paged by the store.
    - The engine asks the same way for what it needs itself: the records a relation points from, a unique value.
    - What is asked for one row each (a record by its id, the rows that point to a record) and comes at the same moment is
      asked together, as one query with `{ in }`: the records of a list are worked out at once, so a list costs the store a
      question per kind, not per record.
  - `matches(entity, row, where)` and `sorted(entity, rows, sort)` answer a stored query for a store that keeps its rows itself;
    `storeContract(make)` checks any store against them, and its transactions.
- The files' contents have a port of their own (`FileStore`): `stage`, `staged`, `keep`, `remove`, `url`.

## A store in Supabase

- An entry of its own, `domain-spec/supabase`, the only one with a library (`@supabase/supabase-js`, an optional peer): the
  store and the files by the client the app made, so with its user's login. The engine runs where the client does, a browser too.
  ```ts
  const backend = connect(engine, {
    store: supabaseStore(client, domain.model),
    files: supabaseFiles(client, { bucket: 'documents' }),
  });
  ```
- `supabaseUpgrade(engine, { prefix, bucket, user, installed, steps })`: the SQL that installs the engine's domain in a
  database, or brings what is installed there to it (see "Installing and upgrading" below): the tables, the functions, the
  files' table and bucket, the policies.
- A table per entity (its name in snake case, after the `prefix`): `id`, `_version`, `_position`, `_seq` (the order the rows were
  first put in), a column per field the store is asked by (`isCompared(field)`), with its type (a number `double precision`, a
  day `date`, a time `time`, a moment `timestamptz`, a date with its time `timestamp`, several values an array), and `_rest`, the
  other fields together as JSON (a group, a list, a state, a file). An index per relation.
  - So the database sorts, filters and pages on real columns, a policy or a constraint can name them, and another tool reads a
    normal table.
- A query is one call of a database function (`_rows`, `_count`), which writes the SQL of a stored query: not the REST API's own
  filters, which cannot sort a text without regard to its case or a choice by its list. A text's order is a collation of its own
  (ICU: `en`, without regard to case and accents, digits by their number), the one the engine compares with.
- A transaction's changes are collected and sent at its end as one call (`_apply`): all of them are kept, or none. What it put, it
  reads: a query within it is the database's rows with its own changes put in.
  - A row it read gets its version checked when it is written: changed by somebody else meanwhile, the whole is a `conflict`.
  - What is read is not one moment's: each question is a request of its own.
- The files: the contents in a bucket of Supabase Storage, each under its id; what is known of each, and whether it is still
  staged, in a table (`_files`). An address is a signed one, which works for an hour (`urlLifetime`).
- Without a `user`, who is logged in reads and changes every table: the rights are only the engine's.
- With a `user`: the engine's rights as the tables' policies, so the database refuses what the engine would, also to who calls
  it past the engine. `open` of the upgrade's answer has what the database does not guard, a sentence each.
  ```ts
  const { sql, refused, open } = supabaseUpgrade(engine, {
    user: {
      id: '(select id from person where account = auth.uid())',
      isAdmin: { sql: `coalesce((auth.jwt() -> 'app_metadata' ->> 'admin')::boolean, false)`, values: [true, false] },
    },
  });
  ```
  - `user`: who asks, as the database knows it: per value of the engine's user that a right reads, the SQL that gives it.
    - A text: a value the rights compare records with (`{ person: user.id }`).
    - With `values`: one the rights' own code decides by (`user.isAdmin || …`), with every value it may have: a right is asked
      once for each combination of them, and the policy has a part for each.
  - A policy each for reading, creating, changing and deleting; a change only of a row that may be read, and as the row is
    before and after it, as in the engine.
  - A right's conditions are written as SQL on the columns: the fields, a path through one record, `exists()` with `own`,
    `today`, `and`, `or`, `not`. Rights of the record another one belongs to (`as`): a row is read where its record is, and
    changed where that record may be changed.
  - A right that names what is no column (a computed field, a filter, a state), or whose function fails without a real user,
    stays open: who is logged in may, and `open` says so. Where reading cannot be said, a change is still guarded by its own right.
  - Never guarded, the engine's alone: the rights of single fields and of actions (named in `open`), the rules, the handlers,
    the checks. So a rule writes as the user: what it writes, the policies must allow that user.
  - A refused write is `forbidden`, like the engine's own refusal. A transaction's rows are written those first that others
    point to, and deleted last: a policy asks for the row a row belongs to.
- Installing and upgrading: one operation, `supabaseUpgrade()`. It gives `{ sql, refused, open }`; the app runs the SQL as the
  database's owner in one transaction (a migration file is one), with whatever it has.
  ```ts
  const { sql, refused } = supabaseUpgrade(engine, {
    installed, // select domain from _installed; left out where nothing is installed
    steps: [rename('meeting.topic', 'title'), drop('meeting.room')],
  });
  ```
  - The database keeps the domain it has, as JSON (`domainToJson`), in the one row of `_installed`, which only its owner
    reads. The SQL writes the new one at its end, and fails at its start where the database has another domain than
    `installed`: an upgrade is never run twice, or from a wrong start.
  - What changes is worked out from the two domains by the engine's `changesOf(installed, model, steps)`, for every backend
    alike; this entry writes the changes as SQL.
  - Worked out: a new entity (its table), a new stored field (its column), a field that has a column now or no longer (its
    values are moved), the functions and the policies (always written anew).
  - By a step (`rename()`, `drop()` of `domain-spec/engine`): an installed entity or stored field that the domain no longer
    has. A field's entity by its name of now. Without its step it is refused: `refused` names it, and `sql` is empty.
    - A step whose name is not installed, or is still in the domain, does nothing: the steps may stay in the code.
  - Always refused: a field whose values are kept in another form (a text that is a number now). The kinds of one text (a
    text, a long text, an email, an address, a choice, a relation) are one form.
- What a table refuses itself, of what its entity's fields say (written with every upgrade, so always the domain's):
  - A required field left empty; a unique value a second time, a link's pair too (empty values as often as wanted); a
    relation to a record that is not there, and the deleting of a record that is still pointed to.
  - So the gap between the engine's question and its write is closed (two users who both found a name free), and who writes
    past the engine is refused too.
  - Only the fields with a column of their own, and no relation of several values. A choice's list, a number's limits and a
    check that is a function are the engine's alone; so is what a deleted record does to those that point to it.
  - An empty field and a missing target are refused in the rows written from then on: a row that is there stays, and is
    refused when it is next written as it is, as by the engine. A unique value needs a table without doubles: with some, the
    upgrade's SQL fails and changes nothing.
  - A refused write is a `conflict`: asked again, the engine's own check answers ("already taken"). A relation's target is
    asked at the transaction's end, so the order of its rows does not matter.
- Queries:
  - A search finds the records that have each word in one of the fields. Empty values are last, in both directions.
  - Without a `sort`: an entity's own order, else its `sort`, else as the records were created.
  - `choices(entity, field, { id, values, show, search, page })`: the records a form offers for a relation, for the values it has now.
- Writes:
  - A change that changes nothing is none: no rule, the same version. An unchanged value may be named, also of a read-only field.
  - `update(…, { version })`: a `conflict` when somebody changed the record since. Without `version` the last one wins.
  - `move(entity, id, { before | after, changes })`: a place and the values it brings (its section) in one step. A place alone changes
    no version.
  - `onRemove` runs before its record is deleted. A relation within a group, a list or a state always holds the other record.
  - A refusal ends the whole transaction, also where a rule caught it.
- Files: `upload` stages one until a record names it, `discard` gives it up, `fileUrl` is its address.
- `provide(entity, { field: function })`: the values of `provided()` fields. The function may be `async`; what it gets and finds is
  without such values, so they never ask each other without end.

## Errors

- A write gives a result; its error has one of the fixed kinds: `invalid`, `conflict`, `forbidden`, `notPossible`, `notFound`.
  - `invalid` names each field with a code. Those only the engine gives: `unknown`, `readOnly`, `notFound`, `unique`, `choice`, `file`,
    and a rule's own.
  - `notPossible` says why: `state` (an action's `when`), or `inUse` (with the `entity` that holds the record, and how many).
- The network and bugs throw. `get` gives `undefined` for a record that is not there or may not be seen.
- Within a transaction everything throws, so nothing is half done.

## Conditions on other records

- One language everywhere: conditions by path, combined by `and`, `or`, `not`. In the description (a filter, the choices, the
  access) also `exists(entity, { … })`: there is another record. Not in a query: there it is a filter's name, so nobody
  asks for records by those they may not read.
- At run time every condition is the same data (`Condition`: `where`, `exists`, `and`, `or`, `not`), also the one of a
  formula.
- A filter that is no field is described, not programmed:
  `({ own, given }) => exists(membership, { board: own('board'), person: given })`, "there is a membership with this meeting's
  board and the asked person". `own` is a field of the record, `given` the filter's value; combined by `not`, `and`, `or`.
  - The function is called once, when it is defined, and gives the description. It is one so that `own` and `given` have the types
    of this place: a wrong field is an error at its condition.
- So a database runs it within the query, and a server in another language reads it.
- `choicesOf(entity, { field: condition })`: which records a relation may point to, beside the entity like its formulas.
  `own` is a field of the candidate, `from` a value of the record that is edited, also across a relation
  (`from('meeting.board')`).
  - The form offers only these, and loads them again when a value they depend on changes. The engine refuses any other.
  - Checked only when one of the fields involved changes: an item whose presenter has left the board can still be edited.

## Between the views and the backend

- One JSON form for all the data provider takes and gives, and two functions that speak it (`domain-spec/wire`): the same for
  every entity, so a server in any language can answer.
  ```ts
  // The views' end: a data provider like the one in memory.
  const data = remoteData(domain, (request) => post('/api/data', request));

  // The backend's end: one request, with the data provider of who asks.
  const response = await answer(backend.dataFor(user), request);
  ```
  - `send` is the app's: how a request gets to the backend (HTTP, its routes) and who the user is are no part of it.
  - A request is one object per function, named by `call` (`find`, `get`, `choices`, `create`, `update`, `remove`, `move`,
    `run`): `{ call: 'update', entity: 'meeting', id, changes, version }`. An action is named as its entity has it.
  - A response: `{ ok: true, value }` or `{ ok: false, error }`, the error a write's refusal as it is. A reading function of
    `remoteData` throws on a refusal, as the data provider's do.
  - Values as in `toJson`: a day and a time as their texts, an empty field left out. In `changes`, `null` empties a field (a
    field left out stays as it is).
  - A condition in its tagged form (`{ kind: 'and', conditions }`, `{ kind: 'where', where }`), a value in it coded by the
    field at its path, a named filter's by its type; `today` stays a reference, which the engine resolves.
  - A record: `id`, `version`, its fields, `hidden` and `related` where there are some, and `can`.
  - Each end checks what it reads: an unknown call, entity, action or field's type is answered as `invalid`, with the place as
    the problem's field (`where.start`). The rights and the rules are the engine's, as without the wire.
  - Files are not sent as JSON: `upload`, `discard` and `fileUrl` are the app's transport's, given as `remoteData`'s third
    argument; without them they throw.
- `domainToJson(domain)`: what a domain describes, as JSON, for a server in another language or a tool: the entities with their
  fields, the formulas, the filters, the checks, the actions, the error codes. A function (a computed field's, a check's test, an
  action's `when`) is `{ kind: 'function' }`: it is code, written again where it is needed. No way back from it to a domain.
- No tRPC: the types come from the description already. An app may use it, or anything else, beside it for what is no entity and
  no action.

## The board manager

### `ids.ts`, `values.ts`

```ts
const OrganizationId = id('organization');
const PersonId = id('person');
const BoardId = id('board');
const MembershipId = id('membership');
const MeetingId = id('meeting');
const AgendaSectionId = id('agendaSection');
const AgendaItemId = id('agendaItem');
const DocumentId = id('document');

// The types the app names itself.
type PersonId = ValueOf<typeof PersonId>;
type BoardId = ValueOf<typeof BoardId>;
```

```ts
const Role = valueType('role', choice(['chair', 'viceChair', 'secretary', 'member']));
const Country = valueType('country', choice(countries));
const ItemDuration = valueType('itemDuration', number({ min: 5, max: 240, step: 5, format: 'minutes' }));
```

### The entities, a file each

```ts
const organization = entity(OrganizationId, {
  fields: {
    name: text({ required: true, unique: true }),
    description: longText(),
    address: group({ street: text(), zipCode: text(), city: text(), country: Country() }),
    website: url(),
    people: computed(number({ required: true })),
  },
});

const person = entity(PersonId, {
  fields: {
    name: text({ required: true }),
    email: email({ required: true }),
    organization: belongsTo(OrganizationId, { onDelete: 'clear' }),
    boards: computed(belongsTo(BoardId, { multiple: true })),
    roles: computed(Role({ multiple: true })),
  },
});

const board = entity(BoardId, {
  fields: {
    name: text({ required: true }),
    description: longText(),
    chair: computed(belongsTo(PersonId)),
    members: computed(number({ required: true })),
    meetings: computed(number({ required: true })),
    nextMeeting: computed(dateTime()),
  },
});

const membership = link(MembershipId, {
  between: { board: BoardId, person: PersonId },
  fields: {
    role: Role({ required: true, default: 'member' }),
    since: date({ readOnly: true, default: today }),
    organization: computed(belongsTo(OrganizationId)),
    email: computed(email()),
  },
  sort: 'role',
});

const meeting = entity(MeetingId, {
  fields: {
    board: belongsTo(BoardId, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    start: dateTime({ required: true }),
    location: text({ default: 'Board room, headquarters' }),
    status: oneOf({
      planned: {},
      held: { minutes: choice(['draft', 'approved'], { required: true }) },
      cancelled: { reason: longText({ required: true }) },
    }, { readOnly: true, default: 'planned' }),
    duration: computed(number({ required: true, format: 'minutes' })),
    end: computed(dateTime()),
    sections: computed(number({ required: true })),
    items: computed(number({ required: true })),
    documents: computed(number({ required: true })),
  },
});

const agendaSection = entity(AgendaSectionId, {
  fields: {
    meeting: belongsTo(MeetingId, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
  },
  order: 'meeting',
});

const agendaItem = entity(AgendaItemId, {
  fields: {
    meeting: belongsTo(MeetingId, { required: true, onDelete: 'cascade' }),
    title: text({ required: true }),
    section: belongsTo(AgendaSectionId, { onDelete: 'clear' }),
    presenter: belongsTo(PersonId, { onDelete: 'clear' }),
    duration: ItemDuration({ required: true, default: 15 }),
    description: longText(),
    minutes: longText(),
    decision: longText(),
    recorded: computed(boolean()),
  },
  order: 'meeting',
});

const document = entity(DocumentId, {
  fields: {
    meeting: belongsTo(MeetingId, { required: true, onDelete: 'cascade' }),
    file: file({ required: true }),
  },
});
```

### `model.ts`

```ts
const model = defineModel([organization, person, board, membership, meeting, agendaSection, agendaItem, document]);
const { formulas, search, filter, choicesOf, check, action } = domainFor(model);
```

### `formulas.ts`

```ts
const computedFields = [
  formulas(organization, {
    people: count(person, 'organization'),
  }),
  formulas(person, {
    boards: collect(membership, 'person', 'board'),
    roles: collect(membership, 'person', 'role'),
  }),
  formulas(board, {
    chair: first(membership, 'board', 'person', { where: { role: 'chair' } }),
    members: count(membership, 'board'),
    meetings: count(meeting, 'board'),
    nextMeeting: min(meeting, 'board', 'start', { where: { status: 'planned', start: { min: today } } }),
  }),
  formulas(membership, {
    organization: through('person.organization'),
    email: through('person.email'),
  }),
  formulas(meeting, {
    duration: sum(agendaItem, 'meeting', 'duration'),
    end: derived(({ start, duration }) => start.add({ minutes: duration })),
    sections: count(agendaSection, 'meeting'),
    items: count(agendaItem, 'meeting'),
    documents: count(document, 'meeting'),
  }),
  formulas(agendaItem, {
    recorded: derived(({ minutes, decision }) => minutes !== undefined || decision !== undefined),
  }),
];
```

### `search.ts`

```ts
const searches = [
  search(person, ['name', 'email', 'organization.name']),
  search(meeting, ['title', 'board.name', 'location']),
  search(agendaItem, ['title', 'presenter.name', 'description', 'decision']),
];
```

### `filters.ts`

```ts
const filters = [
  // The meetings of a person's boards.
  filter(
    meeting,
    'attendee',
    PersonId,
    ({ own, given }) => exists(membership, { board: own('board'), person: given }),
  ),
];
```

### `choices.ts`

```ts
const choices = [
  choicesOf(membership, {
    board: ({ own, from }) => not(exists(membership, { board: own('id'), person: from('person') })),
    person: ({ own, from }) => not(exists(membership, { person: own('id'), board: from('board') })),
  }),
  choicesOf(agendaItem, {
    section: ({ from }) => ({ meeting: from('meeting') }),
    presenter: ({ own, from }) => exists(membership, { person: own('id'), board: from('meeting.board') }),
  }),
];
```

### `actions.ts`

```ts
const cancel = action(meeting, 'cancel', {
  params: { reason: longText({ required: true }) },
  when: ({ status }) => status.is === 'planned',
});

const markHeld = action(meeting, 'markHeld', { when: ({ status }) => status.is === 'planned' });

const approveMinutes = action(meeting, 'approveMinutes', {
  when: ({ status }) => status.is === 'held' && status.minutes === 'draft',
});

const recordMinutes = action(agendaItem, 'recordMinutes', {
  params: { minutes: longText(), decision: longText() },
});
```

### `domain.ts`

```ts
const domain = defineDomain({
  model,
  timeZone: 'Europe/Berlin',
  formulas: computedFields,
  search: searches,
  filters,
  choices,
  actions: [cancel, markHeld, approveMinutes, recordMinutes],
  errors: ['boardBusy'],
});
```

### In the engine: `user.ts`

```ts
type User = { id: PersonId; isAdmin: boolean };

const { allow, handle, onCreate, onSave } = engineFor<typeof domain, User>();
```

### In the engine: `handlers.ts`

```ts
const handlers = [
  handle(
    cancel,
    ({ record, params, tx }) => tx.update(meeting, record.id, { status: { is: 'cancelled', ...params } }),
  ),
  handle(
    markHeld,
    ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'held', minutes: 'draft' } }),
  ),
  handle(
    approveMinutes,
    ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'held', minutes: 'approved' } }),
  ),
  handle(recordMinutes, ({ record, params, tx }) => tx.update(agendaItem, record.id, params)),
];
```

### In the engine: `rules.ts`

```ts
// The item an agenda ends with: a new one goes before it.
const LAST_ITEM = 'Any other business';

const rules = [
  // A new meeting has the items of every meeting, by the board's chair.
  onCreate(meeting, async ({ record, tx }) => {
    const { chair } = await tx.get(board, record.board);

    const add = (title: string, minutes: number) =>
      tx.create(agendaItem, {
        meeting: record.id,
        title,
        duration: ItemDuration.of(minutes),
        presenter: chair,
      });

    await add('Opening and adoption of the agenda', 5);
    await add('Approval of the minutes of the last meeting', 5);
    await add(LAST_ITEM, 10);
  }),

  // An item that is new or got another section goes to the section's end; without a section, before the last item.
  onSave(agendaItem, async ({ record, before, tx }) => {
    if (before !== undefined && before.section === record.section) {
      return;
    }

    const { records } = await tx.find(agendaItem, {
      where: { meeting: record.meeting, section: record.section ?? { empty: true } },
    });

    const last = records.findLast((each) => each.id !== record.id);

    if (last !== undefined) {
      const isLast = record.section === undefined && last.title === LAST_ITEM;

      await tx.move(agendaItem, record.id, isLast ? { before: last.id } : { after: last.id });
    }
  }),
];
```

### In the engine: `access.ts`

The board manager has no rights today; these are made up, to see how they read.

```ts
// Asked for a record with a board: a meeting, a membership.
type OfBoard = { user: User; own: (field: 'board') => Ref<BoardId> };

const ofOwnBoards = ({ user, own }: OfBoard) =>
  user.isAdmin || exists(membership, { board: own('board'), person: user.id });
const ofChairedBoards = ({ user, own }: OfBoard) =>
  user.isAdmin || exists(membership, { board: own('board'), person: user.id, role: 'chair' });

// The agenda is what the minutes are written in: once they are approved, nobody changes it.
const ofOpenMinutes = { 'meeting.status.minutes': { not: 'approved' } } as const;

const access = [
  allow([organization, person, board], {
    read: () => true,
    write: ({ user }) => user.isAdmin,
  }),
  allow(membership, { read: () => true, write: ofChairedBoards }),
  allow(meeting, {
    read: ofOwnBoards,
    write: ofChairedBoards,
    actions: { cancel: ofChairedBoards, markHeld: ofChairedBoards, approveMinutes: ofChairedBoards },
  }),
  // Who may read or change the meeting, may read or change its documents.
  allow(document, { as: 'meeting' }),
  allow([agendaSection, agendaItem], {
    read: ({ user, own }) => user.isAdmin || exists(membership, { board: own('meeting.board'), person: user.id }),
    write: ({ user, own }) =>
      user.isAdmin
        ? ofOpenMinutes
        : and(ofOpenMinutes, exists(membership, { board: own('meeting.board'), person: user.id, role: 'chair' })),
  }),
];
```

### In the engine: `engine.ts`

```ts
const engine = defineEngine({ domain, access, handlers, rules, userId: (user: User) => user.id });

const data = inMemory(engine, { seed: seeds }).dataFor(currentUser);
```

### In a view

```ts
const { records } = await data.find(meeting, {
  where: { attendee: currentUser, status: 'planned' },
  sort: 'start',
  include: { board: ['name'] },
});

const lines = records.map(({ title, related }) => `${title}, ${related.board?.name ?? ''}`);
```

## What is proven

- The description of the board manager above compiles and runs (`src/test/`): 44 deliberate mistakes (a path with a typo,
  another entity's id, a missing formula, a formula of a wrong type, a restricted field read without asking, …) are each a type
  error, for the right reason. For a typo in `own` or `from` the message is hard to read, though at the right condition.
- The compiler needs 0.3 s for 50 entities, 0.9 s for 100 (TypeScript 7). Not measured: the editor's completion.
- The engine's part (handlers, rules, access, queries) runs as it stands here, in memory (`src/test/engine/`): the queries, the
  writes with their rules, and three users with different rights. Another 63 deliberate mistakes are type errors for the right reason.
- `app-kit`'s form and table run on the backend in memory, in jsdom (`../app-kit/src/test/`): showing, editing, creating, the refusals, a
  dialog, an action's parameters, an order with groups. A typo in a field, in `show`, in `title` or in a column is a type error, and so
  is a relation without `show` and a choice without `labels`.
- The board manager's boards, meetings with their actions, members and organizations run on all of it in a browser: the list, a record's page with its people, creating, deleting.
- The store in Supabase keeps the store's contract and runs the board manager with the same records as the one in memory, against a
  real instance (`src/test/supabase.test.ts`): the queries, the changes with their rules, a conflict, a file.
- An upgrade there keeps the rows of a renamed entity and field, takes a dropped field and entity away, adds what is new, and
  cannot be run twice.
- Its tables refuse a unique value that somebody else took between the engine's question and its write, a row past the engine
  without a required value or to a record that is not there, and leave a row alone that was there before.
  - With the rights as policies, each of three users gets from the database what the engine alone gives, and who writes past
    the engine is refused.
  - A list of five meetings is 4 requests, one meeting 5. Not tried yet: a database far away.

## What writing it showed

- The formulas are beside the entities, not in them (see "Computed fields"). It also leaves `board.ts` without any import of
  the meetings.
- The minutes' state belongs to the held meeting (see "States"). The actions set it, it is no computed field: a list is filtered by
  it, and a derived field allows no filter.

## Open

- Nothing that keeps it from being built.
- The views and the engine read one description of the business. A rule is written once; the views use it for quick
  feedback, the engine enforces it.
