# app-kit

`app-kit`: what an app on picoui needs beyond it, so that the app itself is mostly a description of its business: its
entities described in TypeScript, and the forms, the tables, the pages, the routes and the flows made from them, without a
framework or in React, on a backend behind a port. The board manager is its first user.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- A workspace of the root, private (`"private": true`), never published under this name.
- `package.json`'s `exports` point to the source: the apps read it as it is, with no build.

## The two entries (decided)

- `app-kit` (`src/main/index.ts`): the business and the backend (the fields, the entities, the links, the actions, the
  rules, `defineDomain`, the ports, `DataError`, the adapters in memory), and the whole app without a framework, for apps in
  plain DOM and in Lit (see "The views without a framework"): `defineApp`, `entityModule`, `page`, `related`, `listOf`,
  `appElement`, `kitOf`, `bindField`.
  - It loads on a server, too: no element is made there.
- `app-kit/react` (`src/main/react/index.ts`): the views in React: its own `defineApp`, `entityModule`, `page`, `related`,
  `listOf` (the same names, their components React's), `AppRoot`, the router, the lists, the forms, the flows, the
  hooks. It exports nothing of `app-kit` again but `iconImages`.
- No entry for Lit: nothing of the views needs it, and `picoui/lit` has what a Lit app needs besides.
- Code outside `src/main/react/` imports nothing of it, nor React; what needs no React is outside, also where only
  the React entry uses it. It may load Zod, TanStack Query's core and picoui (its main entry and `picoui/internal`). The
  views without a framework are in `src/main/vanilla/`, which only the entry imports; the business and the adapters in
  memory load no library. A test checks it (`src/test/boundary.test.ts`).
  - `sideEffects` of `package.json` is `false`, so a React app's bundle has none of the other views.
- The business is an object of its own, the domain, which an adapter and the app are built on:
  ```ts
  import { defineDomain, inMemoryProvider } from 'app-kit';
  import { defineApp } from 'app-kit/react';

  const domain = defineDomain({ entities: [board, meeting, person], rules });
  const data = inMemoryProvider(domain, { seed });
  const app = defineApp({ domain, title: 'Board Manager', modules: { boards: board, meetings: meeting } });
  ```
  - `entities`: those that a relation or a rule of these names are found by it.
  - `defineApp` refuses a module, a tab or an action's change of an entity that is not one of the domain's.

## The stack (decided)

- Concrete, fixed for every app's views: picoui (every element and component), and in `app-kit/react` React 19. Abstract,
  behind a port, for the rest: the backend, the texts, the files, the current user.
- Zod 4 only inside the kit (its form engine), never in its API, like TanStack Query's core (its cache).
- Peers: `picoui`, `zod`, `@tanstack/query-core`, and for `app-kit/react` (optional) `react`, `react-dom`. No i18next, no
  router's library, no UI library.
- No re-exports of picoui: an app imports picoui's fields and components from `picoui/react`, and only what the kit
  adds or wraps from the kit.
  ```tsx
  import { TextField } from 'picoui/react';
  import { useForm } from 'app-kit/react';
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
- Not in it: layouts and colors (a component of the app's replaces the standard one),
  rights (the server sends what a record allows), business logic (the backend's), texts (a file per language whose keys
  are checked against the description).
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

- What else an entity can say (in use: `../board-manager-next/src/main/domain/entities.ts`):
  - `computed(field)`: a value of any field type that is computed, read only, sortable and filterable (a board's
    chair as a link, a person's boards, the minutes' state as a choice); its function is one of the app's rules.
  - `order: '<parent field>'`: an order of its own within its parent (a position the kit and the adapter keep),
    changed by dragging in its tab (see "Records with an order").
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

- An entity's list in a view of the app's own: `<EntityList entity={meeting} />` (without a framework
  `kit.entityList({ entity: meeting })`), the same table as a module's and a tab's.
  - Its columns, filters, sort, search, pages and actions follow from the entity and its module; each is said only where
    it is another one: what a module's `list` takes, and besides `where`, `fixed`, `actions`, `open`, `title`, `subtitle`, `name`,
    `group`, `numbered`, `sum`. Typed by the entity.
  - With `columns` of its own, the module's `hidden`, `sort` and `filters` do not count.
  - Its lists and conditions may be written in the render: they are compared by what they say.
  ```tsx
  <EntityList entity={meeting} columns={['start', 'title']} sort={{ start: 'desc' }} filters={['start', 'board']} />;
  ```
- A record in a view of the app's own, shown and edited in its place: `<EntityRecord entity={meeting} id={id} />` (without a
  framework `kit.entityRecord({ entity: meeting, id })`).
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
- A module's, a page's and the app's `icon`: a CSS image (`url(…)`), drawn in the color of its place, or an element.
  The kit's own are `iconImages` (`add`, `edit`, …), for an app's own tables and buttons.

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
- `list/ordered-list.ts` has all of it without a framework; `list/entity-list.ts` makes the table of it.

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
  - The form: its fields under a heading of their own (picoui's `FormSection`), bound by their path
    (`field.address.city`). The table: each inner field may be a column, sorted and filtered by its path
    (`address.city`), and a column of the whole by `format`. The record page: a section.
  - How it is stored is the adapter's business (a nested object, columns of their own, an XWiki object).
  - Not in it: rules between its fields (a `check` of the group, later), the group as one compact field.
- Lists of sub-records: `list(fields, { min, max })`, the items any `fields({ … })`, without ids of their own (the
  kit keys them internally): parts of the record (an aggregate), edited in its form and saved with it, all or nothing.
  Parts edited on their own, or more than about a hundred, are an entity of their own (`hasMany`).
  - The form: a section with "Add" in its header and a remove button per item. `display: 'table'` (the default): an
    item's fields in one line, their labels above the first one; below each other in a narrow form, and where a field
    needs the room (a long text, a group, files). `'stack'`: always below each other.
    - Each item is a form of its own (`form/form-list.ts`), its fields named by their place (`lines.2.quantity`), where
      the backend's messages find them; `min` and `max` are the list's. A new record starts with `min` items.
    - The focus: on the new item's first field, on "Add" after a removal.
  - A column: the number of items; the record page: the items as a small table.
  - A record that an item's relation points to is not deleted (`restrict`), whatever its `onDelete`; the same for a
    relation in a group.
  - Not in it: lists in a list's items, another order of the items, totals in the client, filters by the items.
- Files in a form (`form/form-files.ts`): those the record has, each a link with a remove button, and picoui's file upload
  for more. An upload is staged until the form is saved with it; what a save did not take is discarded when the form is
  given up, done or reset. What a closed page leaves staged is the backend's to clear.
- An emptied field is among the submitted values, as `undefined`: so it clears the record's value.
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
- `openForm`'s dialog has the dialogs' `medium` width: room for a row of two fields; `wide` with sections side by side.
- `useForm` and `openForm` (a form in a dialog) take fields or an entity and give typed values; field names are
  checked at compile time (`bind`).
- `createFormValidation(schema)` for a form outside the field types: any schema of Standard Schema (Zod, Valibot,
  ArkType; its types copied, no dependency), `validate(form)` (checks, shows the messages on the fields of the same
  name) and `values(form)` (the checked, typed values), on any `<form>`, also a dialog's (`validate`,
  `nativeValidation: false`).

## The views for every stack (decided)

- What a view shows is worked out once, without a framework; a stack's entry only follows it and renders.
  - Where picoui has a component that takes data, the kit has a model of that data: an entity's list
    (`list/entity-list.ts`, `createEntityList(kit, options)`) gives the parts of picoui's data table (its columns,
    filters, actions, source) and its settings. It is a `Watch`; `update(kit, options)` may be called with each render:
    a part of which nothing changed stays the same object.
  - A record's page (`record/record-page.ts`, `createRecordPage(kit, options)`) is such a model too: it loads the record
    and says its title, badges, subtitle, buttons (disabled where not possible), tabs and what the shown tab has (the
    record's view, a list's options, the app's own content). A stack has only the template of picoui's components.
  - A record in the app's own view (`record/entity-record.ts`, `createEntityRecord(kit, options)`): its fields or its form
    as content, and `edit()`, `save()`, `cancel()`.
  - Where the kit draws markup of its own, a custom element on picoui's component library and its virtual DOM: a value
    that is more than a plain text (`record/value-element.tsx`: links, badges, lines), in a cell and on the record page.
    What it draws is said by data (`record/value-content.ts`, `valueContentOf()`).
- `C` in this code is what a stack renders (React's `ReactNode`): the app's own content (a column's `render`) goes
  through it untouched.
- What the models need of their app and their stack is one object (`ViewKit`, `shared/view-kit.ts`): the data, the cache,
  the texts, the router, the flows, the saved filters, the modules, and how the stack shows a value and a component of
  the app's that gets a record (for the models an `object`: only the stack knows what it is). A stack makes it at one
  place (React: `useViewKit()`).
- A value's link is one to the app's hash, which the router follows like any other link to it.
- A form (`form/form.ts`, `createForm(source, options, texts)`) is a `Watch` too: its bindings, its messages, its submit
  and the focus on the first field with a message. It knows the `<form>` by an element in it (`attach()`).
  - Its fields (`form/form-fields.ts`, `formFieldsOf()`) are data: which of picoui's fields, its binding, its settings
    (options, a relation's `load`), rows and groups. A stack has a component for each kind. No custom element of all
    fields: fields in a shadow root would not belong to the `<form>` around it.
- A form's dialog (`form/open-form.ts`) and the flows (`record/flows.ts`) are one code on picoui's dialogs and toasts,
  whose methods are the same in every stack (`shared/overlays.ts`: what is used of them). A stack gives only two
  contents: a form in a dialog (`showForm`) and the file upload (`showUpload`).
  - The form is made before its dialog, whose loop asks it: each submit, and each request to close (with changes: the
    discard question). "Create another" starts the form anew.
  - A refused submit moves the focus to the first field with a message.
  - After a conflict the record is loaded again: once the form is given up, the record shows as it is now, and "Edit"
    starts from that.
- The app's frame (`app/app-frame.ts`, `createAppFrame(kit, app)`) is a model of picoui's app frame: the modules, the
  crumbs (a record by its title), the menu of where the modules show, and what the path leads to, as data
  (`FramePage`: a list, a record's page, a component of the app's, not found).
- An app's description is read by one code (`dsl/app.ts`, `createDefinitions(isComponent)`), into types for any stack
  (`app/app-spec.ts`). A stack says what a component is, and exports `defineApp`, `entityModule`, … with the types of its
  own components.
- A stack has besides the templates only what is its own: mounting the app, a page's error (React's boundary), its hooks.
- "Delete" on a record's page leads to the list of the module the page is in.

## The views without a framework (decided)

- The whole app as a custom element, made by `appElement({ root, hashPrefix })`; an app writes only its components.
  ```ts
  import { appElement, defineApp, entityModule } from 'app-kit';

  const app = defineApp({ domain, title: 'Boards', home: HomePage, modules: { boards: board } });

  customElements.define('board-manager', appElement({ root: () => ({ app, data, files }) }));
  ```
- A component of the app's, at every place that takes one (`ViewComponent`), is one of two:
  - A function of its props with the app as `kit`, called again when something it read changed. It has no state.
    ```ts
    const HomePage = ({ kit }: { kit: AppKit }) => html`<p>${kit.list(meeting).total} meetings</p>`;
    ```
  - The class of a custom element (its props are properties), for a state, a form, a listener. `kitOf(this)` in a field of
    the class is its app; the element needs `addController()` and `requestUpdate()`, as Lit's have. The kit registers
    a class that is not registered.
    ```ts
    class SearchPage extends LitElement {
      readonly #kit = kitOf(this);
      readonly #form = this.#kit.form(search, { submit: (values) => find(values) });
    }
    ```
- What it shows (`ViewContent`): a text, a DOM node, a function that makes one, or a template of Lit's once the app imports
  `picoui/lit`: picoui's renderers of content draw it, the kit knows no Lit. A function's DOM node is
  replaced with each call; a template's elements stay.
- One object, `AppKit`, in place of React's hooks: `record`, `list`, `data`, `orderedList`, `dataSource`, `entityList`,
  `entityRecord`, `hrefOf`, `navigateTo`, `openForm`, `changes`, `flows`, `texts`. No hooks, no controllers per topic: what a render reads is known
  by its key, so it may be read in any order, in a condition or a loop; it is followed until a render no longer
  reads it.
- `form(source, options)` only for elements (it has a state). Its fields are bound by `bind()` of `picoui/lit`, or
  by `bindField(element, form.field.title)`, which follows the form by itself; `form.fields(layout)` gives the kit's
  own. The `<form>` has `novalidate` and `form.submit` as its listener.
- Dialogs and toasts of the app's own: picoui's controllers (or `picoui/lit`'s), nothing of the kit.
- An element finds its app by a DOM event that bubbles through shadow roots (`app/app-parts.ts`), also in the app's dialogs,
  which are in the app's element.
- An error of a function shows in its place, like in React; one in an element's own render is the element's.
- The kit's views are internal custom elements in the light DOM without a box (`shared/view.ts`, `defineView`), so the
  app's CSS reaches what is in them, drawn with picoui's virtual DOM.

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
- The kit makes the button (disabled, with a tooltip, when not possible), the question or the form dialog, the
  spinner, the toast, the error as the dialog's note, and the refresh.
- The form of an action on one record starts with the record's values of the same names, its title below the dialog's.
- A double click on a row that opens nothing (no page, no file) runs the list's first action on one record, else
  "Edit".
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

- Ports and adapters: the kit knows only four ports, which `AppRoot` and `appElement` take (`data`, `files`, `user`,
  `savedFilters`), besides picoui's `I18nAdapter`. An adapter is written once per backend, not per entity: it reads the
  definitions.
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
- The current user's port (`UserProvider`): `current()` (`CurrentUser`: `id`, `name`, `email?`, `picture?`; `null`
  when signed out), `onChange(listener)`, `signOut?()`. The top bar's user and its menu come from it; the rights come
  with the records (`can`), never from the user's roles in the client.
- The saved filters' port (`SavedFilterStore`): `list`, `save`, `remove` and `setShared?` per list, by its module's
  name; without the port the lists have no saved filters, without `setShared` nothing is shared.
- The kit's adapters for the demos and the tests: `inMemoryProvider`, `inMemoryFiles`, and `localSavedFilters` (the
  browser's `localStorage`, with the made-up shared ones of others); XWiki's is a package of its own.
- Where an action runs and where a rule is enforced is the adapter's business; what the rule is, the definition
  says (see "The rules").
- What was loaded is kept in a cache without React (`data/data-cache.ts`, `createDataCache(domain)`), so every stack's
  entry shares it, with the keys (`data/queries.ts`), the changes with their refresh (`data/data-changes.ts`) and the
  tables' sources (`list/row-source.ts`).
  - Built on TanStack Query's core (`@tanstack/query-core`), which only that file knows: loads shared and canceled, 30
    seconds until data is old, a failed list tried again. No TanStack package for a framework.
  - A framework's layer follows a `Watch` (`state()`, `subscribe()`; another key is another watch) and renders its state
    again: React's is `useWatch` of `react/data/queries.ts`, below `useRecord`, `useList` and `useData`; without a framework
    it is `vanilla/app/kit-reader.ts`.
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
- `src/main/`: `api/` (the public types, a file per topic), `dsl/` (the builders: fields, entities, links, actions,
  rules, `defineDomain`, an app's description), `app/` (the frame, the modules' lookups, an app as it is read), `data/` (`DataError`, the adapters in memory, the cache with its queries and changes), `form/`
  (the form engine: the leaves with their Zod schemas, the core, the form, its fields, its dialog), `list/` (an entity's
  list, the tables' filters as a query, their sources, their relations' options, the saved filters), `record/` (a
  record's page, a record in the app's own view, the flows, a value's content and element), `shared/` (the model's lookups, the values' compare, what
  the views need of a stack), `router/` (the hash's router, the paths), `texts/` (the kit's English texts).
- `src/main/react/`, in the same folders: `api/` (the views' types, the forms'), `dsl/` (`defineApp` and the
  modules, typed),
  `data/` (the hooks on the cache), `form/` (`useForm`, `FormFields`, `useOpenForm`), `list/` (`EntityList`), `record/`
  (`RecordPage`, `EntityRecord`, the flows, the values' views), `app/` (`AppRoot`, `AppRouter`, `appElement`, the links), `shared/` (the
  context, the icons, what the views need of React), `texts/` (`useTexts`).
- `src/main/vanilla/`, in the same folders: `api/`, `dsl/`, `app/` (`appElement`, the running app, the frame, `kitOf` and
  what is read by it), `form/` (`bindField`, the fields), `list/`, `record/`, `shared/` (the views as elements, the app's
  content and components, picoui's elements under internal tags).
- The types both have, but for what they render, are written once with a parameter for it (`shared/typed-views.ts`,
  `form/typed-form.ts`).
- The kit's CSS (the block `app-kit`): `shared/kit-styles.ts`, a `<style>` that the app adds to its document or shadow
  root, first in it, so the app's CSS wins.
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
  - A text with values is a function of them and the locale.
  - Texts that show only where the app has one: a list's subtitle, a field's description, a delete's note, an action's
    question, toast and "keep" button (their keys: the TSDoc of `AppTexts`).
- `defineDomain` checks the entities when the app starts (their names, the title field, a count's field), `defineApp`
  the modules, and both throw.
- `appElement({ root, hashPrefix })`: the app as a custom element (light DOM) for a page that registers it; with
  `hashPrefix` its routes are in the page's hash after it.
- Tests: Vitest in jsdom with picoui's setup (`src/test/setup.ts`), also for the types (`expectTypeOf`): the DSL, the
  in-memory adapter, the form engine, and the whole app, in `react/` and in `vanilla/` (with components in plain DOM and in
  Lit); `*.server.test.ts` in plain Node. `npm test` in the folder.

## Not yet

- `app-kit/vue`: the entry for Vue on the shared models, the first test of their split from React. To design first: its
  templates, its composables, mounting the app, a page's error, the typed `defineApp` and `entityModule`.
- The user in the frame, a table's state in the query string, modules loaded on their first visit.
- The kit's translations (`locales/`), the i18next adapter.

## Open

- Field types after the first version: money with a currency per record, rich text.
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
