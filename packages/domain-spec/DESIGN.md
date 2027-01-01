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
  a backend in PHP, XWiki, and others. Two ways to be one:
  - A store for the engine (`Store`, `FileStore`; see "The engine"): only where the rows and the files are kept is the
    backend's.
  - A server of its own, in any language, that answers the calls as JSON (see "Between the views and the backend").
- The engine is TypeScript, and runs wherever that does: in a browser, in Node, in a function of a cloud. For a server in
  another language:
  - The entities, the formulas of other records, the filters, the choices and the actions' `when` are data, which it reads.
  - The rules, the handlers and the access are written once, in its language: the views never run them. A backend in memory for
    demos and tests needs them in TypeScript too.
  - The functions both sides need (`checks`, a field's `check`, `derived`) depend on the record's values alone: no other
    data, no call, no clock. So they run anywhere. A backend in another language has each written by hand, by its
    name in the description.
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
  - Only a field of the record itself is `restricted`, `unique` or computed: one within a group, a list or a state that
    says so throws when its entity is made. Who may see a part of a record is said for the group, the list or the state as a whole.
  - `password()` is for an action's parameters and a form: an entity with one throws, as no record keeps a password.
  - Limits that leave no value (`min` above `max`), a choice's value twice and a default that is no value of its field throw
    there too.
- A field's data is one of a union by its `kind`: only a relation has a `target`, only a choice its `values`. Several values
  (`multiple`) are a choice's and a relation's, so also a value type's over a choice, and of no other.
- The codes of the built-in checks: `required`, `type`, `choice`, `email`, `url`, `minLength`, `maxLength`, `min`, `max`, `minItems`,
  `maxItems`. One message per field, the first. `step` is no rule, only how a form counts.

## No value

- A field without a value is `undefined`; there is no `null`. JavaScript gives `undefined` itself for whatever is missing
  (`related.board?.name`, `find()`), so a second word for it would only add one. JSON knows only `null`: the adapter translates.
- A field that is not `required` may be empty, and its type says so (`location?: string`). A `default` is a new record's start
  value, no promise that there is one.
  - A group that a new record is not given has its fields' defaults. One that is given is taken as it is, like a state and
    a list's part: a change sets these as a whole.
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
  - Two states with a field of the same name: the path finds both, `status: 'held'` beside it only the one. So it is the
    same kind of field in both (a text, a choice of the same values, a relation to the same entity), else `entity()` throws.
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

- `entity(BoardId, { fields, order, sort })`.
  - `order`: its records have an order of their own among those of the same parent, the relation named. `sort`: the fields
    they are sorted by where nothing else is said. A `link` takes both too.
- A relation names the other one's id, and is one of two, by what becomes of the record when the other one is deleted:
  - `partOf(MeetingId)`: the record is a part of the other one and goes with it (a meeting's agenda item).
    - Required where nothing else is said, unlike every other field. `required: false`: a part of one of several wholes (a
      comment on a meeting or on a task; that it has exactly one of them is a rule's to say, `beforeSave`), or of a tree
      (`parent: partOf(FolderId, { required: false })`: a root has none).
    - No `onDelete` and no `multiple`.
  - `refersTo(PersonId)`: a reference, each of the two lives on its own (an item's presenter). Deleting the other record is
    refused (`onDelete: 'restrict'`, the default), or empties the field (`'clear'`; not a required one's: `tsc` refuses it).
  - So each is written in one way: `onDelete` has no `cascade`, which `partOf` alone says.
  - Nothing else follows from being a part: the rights are said by `allow(…, { as })`, the order by `order`.
  - Only a field that a record keeps as its own says it. `partOf` and `onDelete: 'clear'` throw for a computed field, for an
    action's parameter or result, and within a group, a list or a state: there a relation always holds the other record.
  - The field's data is of one `kind`, `relation`, for both; a part is the one with `onDelete: 'cascade'`.
- A relation is said once, where the id is kept. The other direction is a query; `defineDomain` knows who points to whom.
- Many to many is always a `link`, an entity of its own: a pair is there once, and removing it removes only the assignment.
  A link is a part of both of its records.
  - So `entity()` refuses a `refersTo` of several values that is kept, also within a group, a list or a state. A computed one
    (`collect`) and an action's parameter may have several.
- A part that is only saved with the whole is a `list` (an invoice's lines). What is changed, linked or allowed on its own is
  an entity, a part by `partOf`.
- No field is named `id`, `version`, `hidden`, `related` or `can`: a record has these itself.
- A name (an entity's, a field's, an action's, a filter's, a check's) has letters, digits and `_`, a letter first: it is a
  part of a path (`address.city`) and of an action's key (`meeting.cancel`). Any other throws, and so does one that every
  object of JavaScript has (`constructor`).
- An entity has no title: what a record is called is the views' matter, and is said at each place (see "In `app-kit`").

## Files

- A file is a field like any other: `file: file({ required: true })`. So an entity may have several (`contract`, `invoice`), and none
  is a file itself.
- Its value is read like a group's: `name`, `type`, `size`, `uploadedAt`, `uploadedBy`. A table and a form name them by a path
  (`'file.name'`, `<field.file.name label={t('name')} />`).
  - Only `name` can be changed (to rename it), the others are the engine's.
- An upload is a row that the engine keeps beside the records (`_upload`: the name, the type, the size, the time, the user), and
  its state: `staged` (no record has it yet), `kept` (one has it), `dropped` (its content is to go).
  - A save that takes a file makes it `kept` in its own transaction: a save that fails leaves it `staged`. Only the user's own
    upload is taken, by one record. All but the name is that of the row, whatever the client sent.
  - A file that a record gives up (another one, none, the record deleted) is `dropped` in that transaction, and so is one that
    is given back by `discard()`. Its content is removed once that is saved, then its row.
  - A file in an action's parameters stays `staged` until the handler writes it into a record.
- The file store (`FileStore`) only keeps contents by their ids: `put`, `remove`, `url`.
  - `url(file)` gets the file's name of now and its type, which a download has: the place knows neither.
  - It is one tenant's, like the store (see "Tenants"). `fileStoreContract` checks any file store, also that.
- `backend.sweep({ stagedFor })`: removes what is left: the contents that could not be removed then, and the uploads that no
  record took for a day (or `stagedFor`). A server calls it now and then.
- That "New" uploads several files at once, a record each, does not follow from the entity: the app says it in `onNew`, by an
  `UploadForm` in a dialog (see "In `app-kit`").

## The model and what is beside it

- `defineModel([board, meeting, …])` collects the entities. Only it knows which entity an id belongs to, so what is said about
  the entities is written with the model's builders, once in an app:
  `const { formulas, search, filter, choicesOf, check, action } = domainFor(model)`. Each throws for an entity that is not the
  model's.
- Each of these is a function that gives a value, and registers nothing. `defineDomain` gets them all, so what an app has is seen in
  one place.
- A path (`'board.name'`, `'address.city'`, `'status.minutes'`) is a field of the record, also one within a group or a state
  (one level: not a group's group, and nothing within a list), or such a field of a related record: one relation, not a chain
  of them. The compiler checks it and knows its value's type.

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
    `useToday()` has the business's day (asked once and kept; the forms take it too),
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

- The entity says only a computed field's type: `chair: computed(refersTo(PersonId))`. Its formula is beside the entity, in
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
  - A value of other records that needs itself (a sum of values that are read from that sum) throws in `defineDomain`, with
    the way round. What a `derived` function reads only it knows: that is found when it is computed.
- `today` in a condition or a default is the business's day (see "The day and the clock"), so everybody sees the same next meeting.

## Rules, actions, access

- Rules (`onCreate`, `onSave`, `onRemove`) are functions within the transaction: all of a change is saved, or nothing. `tx` has
  the data provider's functions. `reject('start', 'boardBusy')` refuses, with a message at the field.
- A change through `tx` is checked and calls the rules of what it changes, like any other. Two things differ: it needs no right
  (it acts for the system), and it may set `readOnly` fields.
  - Rules that call each other without end: a fixed limit, at which the transaction ends with an error that names them.
- `beforeSave(meeting, ({ id, values, before, user, today, tx, reject }) => changes)` runs before the checks and the write, for a new
  record (`before` is `undefined`) and a changed one. The changes it gives are part of the same write: one version, `onSave`
  once. They may be `readOnly` fields, and are checked like any value.
  - Its `values` are not checked yet, so each may be missing.
  - What follows a change (other records) stays with `onCreate`, `onSave` and `onRemove`.
- A day's default may be `today`: `since: date({ readOnly: true, default: today })`. It is data, so the views know it too; a
  function as a default would not be.
- An action is described for both (`params`, `result`, `when`) and carried out by a handler in the engine. An action without a
  handler is a type error. Whether the views ask first is `app-kit`'s.
  - `result`: fields like `params`; what the handler gives back, checked, and what `run` gives:
    `action(meeting, 'duplicate', { result: { copy: refersTo(MeetingId, { required: true }) } })`. A handler that gives
    another one is a type error.
  - `on: 'entity'`: an action of the entity as a whole (an import), `run(importMeetings, params)`. It has no record and no
    `when`.
  - `when`: the condition under which it is possible, of the record: `{ status: 'planned' }`. One that asks for other records
    is a function that gives it, called once, for its `own`: `({ own }) => exists(agendaItem, { meeting: own('id') })`.
  - Several records in one step: `run(cancel, [m1, m2], params)`. The handler is called for each in its turn, in one
    transaction: all of them or none. The result is a list.
- Access is a condition per entity and operation: `true`, `false`, or a `where`, which goes into the query. So pages and totals
  are right. What is not allowed is forbidden. Each record comes with `can`; the views know no roles.
  - It may ask for other records: `exists(membership, { board: own('board'), person: user.id })`, `own` a field of the record
    that is asked for. So the user is who they are, and brings no lists of what they belong to.
  - `{ as: 'meeting' }`: the rights of the record a relation names. Who may read the meeting may read its items; who may change it
    may create, change and delete them. A single right can be another one (`{ as: 'meeting', actions: { … } }`).
    - `as` never leads back to an entity (an employee's rights as their boss's, an item's as its meeting's and the meeting's as
      an item's): `defineEngine` throws, as nobody would say these rights.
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

## Who sees what

The engine reads in one of three ways, and plans a store's query by it (`Planner`):

| Read by                                                                                       | The records          | A restricted field  |
| --------------------------------------------------------------------------------------------- | -------------------- | ------------------- |
| `engine`: a formula, an access answer, a rule, a handler, a provider, the engine's own checks | all                  | always              |
| `described`: a named filter, a choice's condition, an action's `when`                         | all                  | as the user sees it |
| `asked`: a user's `where`, `sort`, search and `include`, the fields of a record a user gets   | those the user reads | as the user sees it |

- "As the user sees it": by the field's `read` answer. Who does not see it reads it as empty.
- "Those the user reads", over a relation: the related record's `read` answer, but for its `openFields`.
- The engine's own code (`tx`) reads everything, whatever the place.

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
  same in a `derived` formula, as it runs in the views too.
- `required` is about saving: `create` needs it, and it cannot be emptied.
- The record's `hidden` names the restricted fields this user may not see, so hidden is not taken for empty.
- The engine's own code (rules, handlers, `tx`) sees everything: there `salary` is a `number`.
- Without a `read` for it nobody sees it. A `read` for a field that is not `restricted` is a type error, so no field is missing
  without the views knowing.
- A computed field of a restricted one (`sum`, `min`, `max`, `first`, `collect`, `through`) must be `restricted` too, else it is a type
  error, and `defineDomain` refuses it, also where only the formula's `where` reads it: a department's sum of salaries does not give
  them away by accident. `derived` needs no mark: it is computed from what
  the user sees.
- A filter by it, also a named one of the description (`filter()`), finds only the records whose value the user may see, a sort takes the others as empty: nobody finds a value out
  by trying.

## The engine

- An entry of its own, `domain-spec/engine`: the views import nothing of it.
- `defineEngine({ domain, access, handlers, rules, provided, userId })`. `userId(user)`: what the engine notes a user by (a file's
  `uploadedBy`); only an app with files needs it.
- `connect(engine, { store, files, timeZone })` runs it on a store: `dataFor(user)` is what a user reads and changes, `transaction(run)` a
  change by the engine's own code.
  ```ts
  const backend = connect(engine, {
    store: postgresStore(pool, domain.model, { tenant: 'acme' }),
    files: s3Files(bucket),
    timeZone: 'Europe/Berlin',
  });
  ```
  - A rule has its `tx`, never `dataFor`: with a store whose transactions run one after the other that would wait for the rule itself.
- `inMemory(engine, { seed, timeZone, locale })` is the same on a store in memory (`memoryStore(model, { locale })`, `memoryFiles()`), for
  demos and tests.
  - `seed(entity, records)`: the first records, with ids of their own. They may set read-only fields and call no rules, and are checked
    before anything else is done: wrong ones are told by whatever is asked first.
- The store (`Store`) only keeps the rows: of the model's entities, and of the engine's own, whose names start with `_`
  (`storedModelOf(model)`: both). The rights, the rules, the checks and the computed values are the engine's, the same on
  every store.
  - `read(run)`: reads of one moment, for one request. `transaction(run)`: reads and writes, all of them kept or, if `run`
    throws, none; a read sees the writes before it.
    - Serializable: what it reads and writes is as if the transactions ran one after the other. A store that cannot end one
      so throws a `StoreConflict`, from any call within it or at its end, and has changed nothing. It does not run it again
      itself.
  - In both: `rows(query)`, the answer to a query. A transaction also has `put(entity, rows)` and `delete(entity, ids)`:
    several at once, so what goes with a record, and the places of a move, are one write per entity.
  - A row: `id`, `version`, `position` and `values`, the stored fields as JSON as on the wire. The ids, the versions and the
    positions are made by the engine, the conflict of two changes is its check.
    - The `position` is the place under the parent (the entity's `order`); without one it is when the record was made, so
      such records come as they were created.
  - The store answers the whole of a query (see "What a store's query means"): the conditions, the search, the sort, the
    page, the number of all, the computed values and what the user may do with each record. The engine asks no record
    alone what a list asks.
    - A list is one query, and one more for each relation that is included. So are a record, and the choices of a relation.
    - What a function makes (`derived()`, `provided()`) is the engine's: of a record that was read.
    - What goes along with a deleted record (its parts, and theirs) is found level by level: a query per relation for all
      records of a level, however many these are. A rule of a deleted record is called for each, those of a level before those of the next.
    - What is asked for one row each at the same moment (records by their ids) is asked together, as one query.
    - Within a request or a transaction an answer is kept until a row it was made of may have changed.
  - A store is beside its database: its reads and writes within `run` are awaited one by one. A database reached per
    request over HTTP is no store; there the backend is on the server and the views reach it by `domain-spec/wire`.
  - `storeContract(make)` checks any store: its answers against those of `answerQuery`, and its transactions.
- The files' contents have a port of their own (`FileStore`): `put`, `remove`, `url`.
- `changesOf(installed, model, steps)`: what changes for a backend from the domain it has installed (as `domainToJson` gave
  it) to the domain of now: new entities and stored fields worked out, a renamed or dropped one by a step (`rename()`,
  `drop()`), a field whose values are kept in another form refused, also one within a group, a list or a state, and an
  installed domain of another `format` as a whole. A backend
  writes the changes in its own way.
- Queries:
  - A search finds the records that have each word in one of the fields. Empty values are last, in both directions.
  - Without a `sort`: by the entity's `sort`, where it has one. What is equal by the sort: by the records' places (the entity's
    `order`), without an `order` as they were created; at last by the id.
  - `choices(entity, field, { id, values, show, search, page })`: the records a form offers for a relation, for the values it has now.
- Writes:
  - A change that changes nothing is none: no rule, the same version. An unchanged value may be named, also of a read-only field.
  - `update(…, { version })`: a `conflict` when somebody changed the record since. Without `version` the last one wins.
  - `move(entity, id, { before | after, changes })`: a place and the values it brings (its section) in one step. A place alone changes
    no version.
  - `onRemove` runs before its record is deleted. A relation within a group, a list or a state always holds the other record.
  - A relation's record must be there, and one the user names must be one they may name. What a default or a rule sets is not
    the user's: it may name a record they may not read.
  - A refusal ends the whole transaction, also where a rule caught it.
- Files: `upload` stages one until a record names it, `discard` gives it up, `fileUrl(entity, id, path)` is its address, by the path of
  its field, also within a group (`contract.scan`).
  - An upload becomes the file of one record, at one place: a second one that names it is refused (`file`), also within
    one change. An action's parameters are no place: its handler gives the file to a record.
- `provide(entity, { field: function })`: the values of `provided()` fields. The function may be `async`; what it gets and finds is
  without such values, so they never ask each other without end.

## Tenants

- A tenant is a customer of the app: one of several whose data is apart. The domain does not know of it: no entity, rule or
  right names a tenant, so none can forget it.
- A backend per tenant, on a store and a file store that are that tenant's:
  ```ts
  const backendOf = (tenant: Tenant) =>
    connect(engine, {
      store: postgresStore(pool, domain.model, { tenant: tenant.id }),
      files: files.storeOf(tenant.id),
      timeZone: tenant.timeZone,
    });
  ```
- A tenant's id has 1 to 64 small letters, digits, `.`, `_` and `-`, and begins and ends with a letter or a digit (`acme`, `acme.com`, a
  UUID); every store throws for another one. So it is the name of a folder and a part of an address as it is.
- The store adds the tenant to all it reads, writes and deletes. So the ids, the unique values, the first records, what a
  filter counts and `sweep()` are each tenant's own.
- Who asks is a user of this tenant: the app's server checks that before it takes the backend.
- The tenants have one domain and one upgrade. There is no query over several of them: a job of the night runs for each.
- `storeContract` checks it of every store, with two tenants that have rows of the same ids. In memory:
  `memoryStores(model)` gives a tenant's store by its name.

## The store in PostgreSQL

- `domain-spec/postgres`: `postgresStore(pool, model, { tenant, schema })` and `upgradePostgres(pool, domain, { steps, schema,
  locale })`. Without a library: the pool is the app's, of `pg` or of the same form. An app without tenants always names the same one.
- A table per entity, for all tenants: `tenant_id` and `id` (together the key), `version`, `position`, `values` (JSON) and
  `keys`: the fold of each text and a sortable text of each day and time, which the store writes and compares by. The database's own
  time types know no nanoseconds and no zone's name.
  - A relation of one record has a column of its own, made by the database from `values`, with an index: under a policy the
    database uses no index on an expression over JSON.
  - No foreign keys and no unique indexes: both are the engine's checks, and a store takes the rows as they come.
- Two locks between the tenants:
  - Each statement names the tenant.
  - Row level security, forced also on the tables' owner: a policy compares `tenant_id` with the setting `app.tenant_id`, which each
    transaction sets for itself alone. Without it no row shows. A superuser and a role with `BYPASSRLS` pass it, so the
    pool's user is neither.
- The transactions of a tenant run one after the other, by a lock in the database, also those of several servers. Within a
  server they wait for their turn without a connection, so a busy tenant does not take the pool from the others.
  - Not the database's `serializable`: it notes what was read by the page or the table, so tenants that share a table
    would be each other's conflicts.
  - A read waits for none: it sees the moment it began (`repeatable read`).
- A text's NUL and half a character have no place in the database: each is kept as `U+FFFD`.
- `upgradePostgres` makes the tables, or brings them from the installed domain to this one by `changesOf()`, in one transaction. It
  does nothing where the domain is there already, so an app may call it at each start, also several servers at once.
  - The pool's user owns the tables. An app that reads with another role grants it the rights itself.
  - The order of the texts (`locale`) is a collation it makes, the same for all tenants.

## The files on the disk

- `domain-spec/disk`: `diskFiles({ folder, url, secret, urlLifetime })`, one for all tenants: `storeOf(tenant)` is a tenant's file store,
  `serve(request)` what the app's server answers with at `url`, one route for all.
  ```ts
  const files = diskFiles({ folder: '/var/lib/app/files', url: '/files', secret });
  ```
  - `serve` takes a `Request` and gives a `Response`, the web's own types: the app's server brings its requests to that form.
- An address names the tenant, the file, its name and type and until when it works (an hour by default), signed with
  the secret (HMAC). Who may read the record is given one (`fileUrl`); who has it reads that file without a login, so it ends soon.
- `serve` shows a picture, a PDF, a plain text, a sound and a video in the browser. All else is a download, above all HTML and
  SVG: their scripts would run as a page of the app. It gives parts (`Range`), which a video needs.
- A folder per tenant, a file per id, named as they are. A file's id has the form of a tenant's (the engine gives UUIDs), another one
  throws: so no name leads out of the folder.
- A content is written beside its place and moved there when it is whole and on the disk.
- Several servers need the same folder and the same secret. A backup has the database and the folder, the database first: a file
  without a record is no harm, a record without its file is.
- What signs the addresses and answers at them (`serving/`) knows no disk: every file store whose place has no addresses of its own
  has the same.

## The files in S3

- `domain-spec/s3`: `s3Files({ endpoint, region, bucket, credentials, urlLifetime })`, one for all tenants, in a bucket of Amazon S3 or of
  a storage with its interface. `storeOf(tenant)` is a tenant's file store.
  ```ts
  const files = s3Files({
    endpoint: 'https://s3.eu-central-1.amazonaws.com',
    region: 'eu-central-1',
    bucket: 'app-files',
    credentials,
  });
  ```
- No `serve`: a browser gets a file from the storage itself, by an address the storage checks (signed, an hour by default, seven
  days at most). As on the disk, who has the address reads that file without a login.
- A content is at `<bucket>/<tenant>/<id>`, the ids checked as on the disk. That name is all that keeps the tenants apart: the
  credentials are the app's, for the whole bucket. The bucket is not open to the public.
- The credentials may read, write, delete and list (`s3:ListBucket`): without the last, the storage answers "forbidden" for a file that
  is not there, and `url` throws. A function gives credentials that change (a role's); an address ends with them.
- The type and the name are in the address, not at the content, so a renamed file needs no copy. What is shown and what is a
  download is as on the disk.
- No library: the signature (AWS Signature Version 4) is made with the web's own `crypto`.
- A file is one request: at most 5 GB, and its progress is told only at the end. More needs S3's multipart upload, left out to keep
  this small and without a library; an app that needs it writes a `FileStore` on Amazon's (`@aws-sdk/lib-storage`, Apache License 2.0).
- A request is made three times where the storage is busy or not reached. Another refusal is thrown with the storage's code.
- The bucket is in the path of the address, never in its host: every storage takes that form.

## Folders and files by paths

- `domain-spec/file-system`: `fileSystem(data, { folder, document })`, short forms of the data's own calls, for an app whose folders and
  files are two of its entities:
  ```ts
  const folder = entity(FolderId, {
    fields: { name: text({ required: true }), parent: partOf(FolderId, { required: false }) },
  });
  const document = entity(DocumentId, { fields: { folder: partOf(FolderId), file: file({ required: true }) } });

  const fs = fileSystem(data, { folder, document });

  await fs.createFolder('/Contracts/2027');
  await fs.write('/Contracts/2027/plan.pdf', file);
  await fs.list('/Contracts', { recursive: true, kind: 'file' });
  ```
  - The fields have these names. Both entities may have more; another required one needs a default, or `write` and `createFolder` are
    refused. With `folder` required there are no files at the top.
- Only short forms: it works on any `Data`, also one elsewhere (`remoteData`), with the user's rights, and no file store knows a folder.
  So a folder that is moved is one changed record.
- A path is a text, always a whole one: there is no current folder, as a server has many users at once. `.` and `..` throw.
- What is found is a `FileEntry`, by its `kind` a folder or a file, with its `record`. `type` is the content's, and `uploadedAt` and
  `uploadedBy` are of the content, which may be younger than the record. It has no methods but a folder's `resolve`, which only makes a path.
  - In the place of a path it stands for its record, by its id, also where that was moved meanwhile.
- `list` asks level by level: two queries for each, however many folders it has. Its filters are functions of an entry, which run on
  what was loaded; over very many files `data.find` is faster. A folder left out by `folderFilter` is not gone through.
- `createFolder` makes the missing ones above, too, a record each: not all or none. `write` makes none.
- `move` takes the whole new path, and replaces nothing.
- A name is looked for as every text: whatever its case and its accents; the one that is written so first.
- No rule of the domain: who changes the records by `data` may give two the same name in a folder (a path then finds the one that was
  there first), or a folder itself as its parent.

## Two changes at once

- A change is made on the records as they are, as if it was the only one: the store's transactions are serializable. So
  a unique value is there once, and nothing that a check or a rule read is another one when the change is saved.
- Where the store throws a `StoreConflict`, the engine runs the whole change again, at most three times; then the write is
  refused as a `conflict`, and `Backend.transaction` throws it.
- So a handler, a rule and the function of `Backend.transaction` may run more than once for one change. They change nothing
  but through `tx`.
- Two users who edit the same record: `update(…, { version })` refuses the second one (`conflict`). Without a `version`
  the last change counts.

## The day and the clock

- The time zone and the clock are the backend's, not the domain's: `connect(engine, { store, files, timeZone, clock })`. A
  backend per customer has the customer's time zone. An unknown one throws a `RangeError` there.
  - `clock: () => Temporal.Instant`, the computer's by default; a test gives its own.
- The clock is read once for a request, and once for each try of a change. All in it is of that moment: `today` in a condition
  and as a default, an upload's time, a new record's place. So a change that goes past midnight has one day.
- A handler and a rule get the day as `today`. A view asks for it: `const { today, timeZone } = await data.about()`.

## What a store's query means

A store answers a whole query (`StoreQuery`, `domain-spec/engine`): the rows a test holds for, in an order, a page of
them, their number, and more values per row. A plan is data, so a store in another language reads it. What it means is one
function, `answerQuery`; a store that cannot work a query out itself calls it over its rows.

- A value is a list: none, one or several.
  - `id`: the row's id.
  - `field`: what is at the path; `undefined`, `null`, `''` and `[]` are none; a list is its values that are not
    none. Where a name of the path meets a list of parts (a list field), the rest is read of each part: all of them
    in one list.
  - `related`: for each id of `by`, in their order, the row of `entity` with it (none where there is no such row, or
    its `where` does not hold for it), then its `value`; all of them in one list. Within `where` and `value`, that
    row is the row, and the row around is `up` 1.
  - `others`: over the rows of `entity` for which `where` holds (the row around is `up` 1). `count`: their number,
    always one value. The others read `of` of each row, without the none: `sum` their sum, 0 of none; `min` and `max`
    the least and the greatest by the type's order, none of none; `first` the first and `collect` all of them, in the
    order of `sort`, then of the rows' `position`, then of their ids; `collect` has an equal value once.
  - `guarded`: the value where the test holds for the row, else none.
- A value's type: a `field`'s is given; `id` is `key`; `related` and `guarded` have their value's; `count` and `sum`
  are `number`, the other `others` have their `of`'s.
- A test has two answers, yes and no; a value that is none is no error.
  - `equals`: one of the value's is equal to one of the operand's. `contains`, `atLeast`, `atMost`, `under` (less
    than): one of the value's and one of the operand's are so. None on either side: no.
  - `empty`: the value is none.
  - `exists`: there is a row of `entity` for which `where` holds (the row around is `up` 1).
  - `and` of none: yes. `or` of none: no.
- The rows of an answer: those the `where` holds for; in the order of the sort's keys, a key by the first of its
  values, none last in both directions; equal ones by their `position`, then by their ids' code units; then the page.
  `total` counts before the page.
- `selected`: a value that is not `many` as its one value or `undefined`, a `many` one as a list, a test as a
  boolean. `many`: a `field`'s is given; a `related` is when its `by` or its `value` is; `collect` is; `guarded` as
  its value.

How the types compare (`StoreType`):

| Type                       | Equal                         | Order                                                               | A part (`contains`)           |
| -------------------------- | ----------------------------- | ------------------------------------------------------------------- | ----------------------------- |
| `text`                     | their folds are               | the locale's collation, without case and accents, digits as numbers | the fold has the other's fold |
| `key`                      | exactly                       | by code units                                                       | no                            |
| `number`                   | as numbers                    | as numbers                                                          | no                            |
| `boolean`                  | the same                      | `false` first                                                       | no                            |
| `date`, `time`, `dateTime` | the same moment of their kind | by time                                                             | no                            |
| `instant`, `zonedDateTime` | the same instant              | by the instant                                                      | no                            |
| `{ rank }`                 | exactly                       | by the place in the list                                            | no                            |
| `json`                     | not compared                  | not compared                                                        | no                            |

- The fold of a text: `text.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()`.
- The collation: `new Intl.Collator(locale, { sensitivity: 'base', numeric: true })`, the Unicode collation of the
  locale at its first level, which a database with ICU has too.
- A store may keep what it needs to answer so (a folded copy of a text, an instant beside a zoned time). What it
  answers is the table's.

## Errors

- A write gives a result; its error has one of the fixed kinds, asked in this order, the first that applies:
  1. `malformed`: what was asked is no request of this domain: its shape, a name in it (`code`, and the place `at`). The
     client's mistake, not the user's: a view shows a general error, no field's.
  2. `notFound`: the record is not there, or the user may not read it.
  3. `forbidden`: the user may not do this to it.
  4. `conflict`: the version is not the record's.
  5. `notPossible`: `state` (an action's `when` does not hold), or `inUse` (with the `entity` that holds the record, and how
     many).
  6. `invalid`: the values or the parameters, each field with a code. Those only the engine gives: `readOnly`, `notFound`,
     `unique`, `choice`, `file`, and a rule's own.
- So a refusal tells nothing of a record to who may not know it, and nothing of values to who may not change them.
  - An action with several records asks 2 to 5 of each, then its parameters once.
  - `move` asks the right to change its record, and to read the one it goes beside.
  - `create`: `forbidden` first where the user may create none at all. A right that depends on the values is asked of valid
    ones, so it comes last.
- In process `malformed` is an exception, a `QueryError`: there it is a programmer's mistake. Over the wire it is an answer (see
  "Between the views and the backend"). A wrong query of a rule, a handler or an access answer is the server's fault: a
  plain error, never `malformed`.
- The network and bugs throw. `get` gives `undefined` for a record that is not there or may not be seen.
- Within a transaction everything throws, so nothing is half done.

## Conditions on other records

- One language everywhere: conditions by path, combined by `and`, `or`, `not`. In the description (a filter, the choices, the
  access) also `exists(entity, { … })`: there is another record. Not in a query: there it is a filter's name, so nobody
  asks for records by those they may not read.
- A condition is written in the short forms (`{ status: 'planned', start: { min: today } }`) and read in one form, the checked
  one (`CheckedCondition`): `compare` (a path, an operator, what it is compared with), `empty`, `filter`, `exists`, `not`, `and`,
  `or`. So is a query (`CheckedQuery`), with its sort, its page and what it brings along.
  - `checkCondition` and `checkQuery` (`domain-spec/reading`) are the only code that reads the short forms. Everything else, the
    engine and a server in another language, reads the checked one.
  - What is wrong is refused there, as a `QueryError` with a `code` and the place (`at`): the conditions of the description
    in `defineDomain`, an answer of the access when it is first asked, a query's when it is asked. Refused are a path that is none, that
    a function works out, within a list's parts or to a password; an operator the field does not have; a value of another
    kind than the field's; a reference its place does not have.
  - What a condition may use is its place's (`ConditionScope`):

    | Where               | References              | `exists()` | A filter by its name |
    | ------------------- | ----------------------- | ---------- | -------------------- |
    | a formula's `where` | `today`                 | yes        | no                   |
    | a named filter      | `own`, `given`, `today` | yes        | no                   |
    | a choice            | `own`, `from`, `today`  | yes        | no                   |
    | an action's `when`  | `own`, `today`          | yes        | no                   |
    | an access answer    | `own`, `today`          | yes        | no                   |
    | a query's `where`   | `today`                 | no         | yes                  |

  - A restricted field is asked as the user sees it: who does not see it asks by an empty value.
  - What `and()`, `or()`, `not()` and `exists()` gave is told from conditions by field (whose names are the app's, `kind`
    too) by a mark: a registered symbol (`Symbol.for`), so two copies of the package know each other's.
- A filter that is no field is described, not programmed:
  `({ own, given }) => exists(membership, { board: own('board'), person: given })`, "there is a membership with this meeting's
  board and the asked person". `own` is a field of the record, `given` the filter's value; combined by `not`, `and`, `or`.
  - A reference is all that is asked of a field (`{ person: given }`), not a limit of it (`{ salary: { min: given } }`: a
    type error, and `defineDomain` refuses it); only `today` is one.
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
    `remoteData` throws a `QueryError` for one that is `malformed`, as the data provider in process does; a write gives it as its
    result.
  - Values as in `toJson`: a day and a time as their texts, an empty field left out. In `changes`, `null` empties a field (a
    field left out stays as it is).
    - A record's group without any value is sent as `{}`: a group that is left out was not asked for, or is hidden.
  - A condition in its tagged form (`{ kind: 'and', conditions }`, `{ kind: 'where', where }`), a value in it coded by the
    field at its path, a named filter's by its type; `today` stays a reference, which the engine resolves.
  - A record: `id`, `version`, its fields, `hidden` and `related` where there are some, and `can`.
  - Nothing a client sends makes `answer()` throw: what is no request of the domain is answered as `malformed`, with the
    place (`at`: `where.start`). What it throws is a fault of the server. The rights and the rules are the engine's, as
    without the wire.
    - The code `shape`: the request's parts (`ids`, `sort`, `page`), an unknown call, entity or action, a name in `show`, a key of
      the query, a `move` of an entity without an `order`. Else the query's own (`checkQuery`), and `path` for a field that is
      none.
    - A value of another type than its field's is the user's to correct: `invalid`, at the field (`type`).
  - Files are not sent as JSON: `upload`, `discard` and `fileUrl` are the app's transport's, given as `remoteData`'s third
    argument; without them they throw.
- `domainToJson(domain)`: what a domain describes, as JSON, for a server in another language or a tool: the entities with their
  fields, the formulas, the search, the filters, the choices, the checks, the actions, the error codes. No way back from it to a
  domain.
  - `format`: the number of its form. A later form that a reader of this one would take wrongly has the next number, and
    `changesOf` refuses an installed domain of a form it does not know.
  - A function (a computed field's, a check's test) is `{ kind: 'function' }`: it is code, which a backend in another language
    has written by hand, under the function's name there.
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
    organization: refersTo(OrganizationId, { onDelete: 'clear' }),
    boards: computed(refersTo(BoardId, { multiple: true })),
    roles: computed(Role({ multiple: true })),
  },
});

const board = entity(BoardId, {
  fields: {
    name: text({ required: true }),
    description: longText(),
    chair: computed(refersTo(PersonId)),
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
    organization: computed(refersTo(OrganizationId)),
    email: computed(email()),
  },
  sort: 'role',
});

const meeting = entity(MeetingId, {
  fields: {
    board: partOf(BoardId),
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
    meeting: partOf(MeetingId),
    title: text({ required: true }),
  },
  order: 'meeting',
});

const agendaItem = entity(AgendaItemId, {
  fields: {
    meeting: partOf(MeetingId),
    title: text({ required: true }),
    section: refersTo(AgendaSectionId, { onDelete: 'clear' }),
    presenter: refersTo(PersonId, { onDelete: 'clear' }),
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
    meeting: partOf(MeetingId),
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
  when: { status: 'planned' },
});

const markHeld = action(meeting, 'markHeld', { when: { status: 'planned' } });

const approveMinutes = action(meeting, 'approveMinutes', {
  when: { status: 'held', 'status.minutes': 'draft' },
});

const recordMinutes = action(agendaItem, 'recordMinutes', {
  params: { minutes: longText(), decision: longText() },
});
```

### `domain.ts`

```ts
const domain = defineDomain({
  model,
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

const data = inMemory(engine, { seed: seeds, timeZone: 'Europe/Berlin' }).dataFor(currentUser);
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

## What writing it showed

- The formulas are beside the entities, not in them (see "Computed fields"). It also leaves `board.ts` without any import of
  the meetings.
- The minutes' state belongs to the held meeting (see "States"). The actions set it, it is no computed field: a list is filtered by
  it, and a derived field allows no filter.

## Open

- Nothing that keeps it from being built.
- The views and the engine read one description of the business. A rule is written once; the views use it for quick
  feedback, the engine enforces it.
