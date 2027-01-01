# domain-spec: the improvement plan

A plan from a review of the source as it is: the flaws of the design, the design to get to, and the steps there,
written for the agent who carries it out. It stands alone.

- The review was by reading: no test, build or script was run for it.
- Its questions are answered: "Decided" has the answers. It is carried out without asking the user.
- This run is Part A. Part B's steps are later runs, each started by the user.

## How to work with it

- Read first: `AGENTS.md` and `DESIGN.md` of this package, `packages/picoui/CONVENTIONS.md`, the root's `AGENTS.md`.
  Their rules apply (English, named exports, `.js` in relative imports, no `any`, comment lines of at most 100
  characters, no history in code or docs, never `git commit` or `git push`, no new dependency, no entry in a TODO or
  "Open" list).
- The user's GO for Part A is given with this plan: no step waits for a yes, and no question is asked. What the plan
  leaves open is settled in its sense and named in the report.
- Before step A1: `npm test` in this folder and `npm run typecheck` in the root. What fails there is noted in the
  report and does not count against a step.
- The steps in their order. A step is done when its "Done when" holds and these pass: `npm test` here,
  `npm test` in `packages/picoui-demo-apps/packages/app-kit`, `npm run typecheck` and `npm run format:check` in the
  root.
- A step changes its consumers in the same step: `app-kit` and `board-manager-next` (both in
  `packages/picoui-demo-apps/packages/`), and the tests. "Consumers" names what breaks. pico:apps is never changed.
- A step changes the docs in the same step: `DESIGN.md` (the decision, not the alternatives), `AGENTS.md` (the entries,
  the code), `README.md`.
- Where a step says "keep the rule", the behavior of today stays and only its place or form changes. Where the source
  turns out other than this plan says, the step is carried out in the plan's sense, and the report says what differed.
- The names in this plan (types, functions, files) are the ones to use.
- After a step, `Done.` is written as the first line below its heading: a later session goes on at the first step
  without it.
- The report, at the end of the run, to the user: the steps done; where the source differed and what was done then;
  the tests whose expected values changed, and why; what is left.

## What stays as it is

- How an app describes its business: `entity`, `link`, the fields, the value types, `defineModel`, `domainFor`, the
  formulas' builders, `search`, `filter`, `choicesOf`, `check`, `defineDomain`.
- The data provider's calls and their results (`find`, `get`, `choices`, `create`, `update`, `remove`, `move`, `run`,
  `upload`, `discard`, `fileUrl`), `Result`, `WriteError`'s kinds of today, `UserRecord` with `can`.
- The engine's builders (`allow`, `handle`, `beforeSave`, `onCreate`, `onSave`, `onRemove`, `provide`,
  `defineEngine`), `connect`, `inMemory`, `seed`.
- The four entries and what each may import (`src/test/boundary.test.ts`).
- Access stays functions that are asked per request and give yes, no or a condition (see "Decided").

## The flaws

Each with the place that shows it. F1 to F3 are the ones the others hang on.

### F1. The store cannot be asked what the description says

- `StoredQuery` (`api/store.ts`) knows an entity's own stored fields of twelve kinds (`storedKinds`,
  `engine/stored.ts`), nothing else.
- Not in it: a path over a relation (`board.name`), a formula (`members`), a state (`oneOf` is no stored kind), a date
  and time with its zone, `exists()`, the search, a restricted field, and every right that is more than own fields.
- `Reader.find` (`engine/reader.ts`) lets the store page only when the whole `where`, the whole read right and the
  whole sort are stored fields and nothing is searched. Else it reads every row the stored part leaves, then filters,
  sorts and pages in memory, and reads the formulas' rows per record.
- More places read a whole entity: `Reader.choices` (`rows.all(target)`), `Transaction.#isTaken`,
  `Transaction.#pointersTo` (every entity with a group, a list or a state), `Evaluator.#candidates`.
- So two sentences of `DESIGN.md` hold on a database only for the plainest list: "a database runs it within the
  query", and "pages and totals are right". The store kept in the boxroom notes 4 requests for a list of five
  meetings.

### F2. Nothing says what holds for two changes at once

- The comment of `Store.transaction`: "how it is kept apart from others at the same time is the store's".
- The engine decides by reading, then writes: `unique` (`#isTaken`), the version (`conflict`), `inUse`
  (`#pointersTo`), a relation's target (`#missing`), the rights, the place at the end (`#endOf`), `move`'s new
  places.
- `memoryStore` runs its transactions one after the other, so no test meets it, and `storeContract` has no case of two
  transactions.
- On a database at its usual isolation each of these checks passes twice: two records with one unique value, a change
  on top of a version that is gone, a record removed while another one starts to point to it.

### F3. A condition has no one reader

- The short forms (`{ in }`, `{ min, max }`, a reference, a filter's name) are read in eight places: `dsl/domain.ts`
  (`checkQueries`, `fieldsIn`), `engine/stored.ts` (`storedPart`, `asked`, `matches`), `engine/evaluate.ts` (`matches`,
  `holds`), `engine/fits.ts`, `engine/rights.ts` (`namesIn`, `valuesIn`), `engine/transaction.ts` (`namesFrom`),
  `wire/codec.ts` (`askedFromJson`), `reading/paths.ts` (`isQueryable`).
- Doubled: `isRef` three times, the list of the operators twice (`limitNames`, `operators`), `idField` twice, `plain`
  twice.
- A wrong condition is found where it is evaluated, as a plain `Error`: an unknown operator, two operators, a
  reference in a limit, `exists()` in a query, a path a function works out.
- The wire reads only days and times by their field. A client's `{ name: { contains: 5 } }` or
  `{ start: { min: { ref: 'own' } } }` reaches the engine and throws there.

### F4. Who sees what is not one rule

- Read without the user: the formulas over other records (`Evaluator.#ofOthers`), `exists()` (`holds`), a `through`
  path (`#through`). Read as the user sees it: a condition's own fields, a path over a relation.
- Each is right in its place. But nothing says which reading a new place gets, and a named filter reads the records
  one way and its fields the other.
- Nothing keeps a restricted value from leaving through a field that is not restricted: `through('person.salary')` or
  `sum(employee, 'team', 'salary')` on a plain computed field is accepted (`dsl/domain.ts` has no such check), and
  everybody who reads the record reads the value.

### F5. How values compare is three rules, written nowhere

- The same text: exactly (`sameValue`: `Object.is`), also for `unique`. A part of a text: lower-cased
  (`fits.ts`: `toLowerCase().includes`), so does the search. The order: `Intl.Collator('en', { sensitivity: 'base',
  numeric: true })` (`reading/compare.ts`), where "Anna", "anna" and "Änna" are equal.
- The locale is fixed to `en`.
- A store has to give the same answers and has nothing to go by: `storeContract` has one case of an upper-case
  `contains`, none of an accent, a number in a text, a composed and a decomposed letter, a `false` beside no value.
- The times are stored as their texts (`valueToJson`: `String(value)`), "those whose texts are in their order"
  (`stored.ts`). An instant's text is not: `…T10:00:00.5Z` sorts before `…T10:00:00Z`. The memory store reads the
  values first, so it is right; a store that compares the texts is not, and the contract has no such case.

### F6. The description reads the computer's clock

- `defineDomain` gives `today: () => Temporal.Now.plainDateISO(timeZone)`. The description is said to be data that
  the views and the engine read; this part is a function of the computer it runs on.
- The views call it in the browser (`app-kit`'s forms, the board manager's home), the engine on the server: two
  clocks for one business day.
- Within one change `domain.today()` is asked several times (`#startOf`, `Evaluator.#resolve`); around midnight a
  change sees two days.
- The tests can only fix the day by replacing `Temporal.Now` (`vi.spyOn`, in five test files).

### F7. Not all of the description is data

- An action's `when` is a function of the record (`api/domain.ts`). `domainToJson` writes `{ kind: 'function' }`.
- So it cannot be a part of a query (the records an action is possible for), a backend in another language cannot
  read it, and it is the only condition of the description that is no condition: the filters and the choices are.
- The checks of several fields and the `derived` formulas are functions too. They compute, which the conditions'
  language cannot say; they stay (see "Decided").

### F8. A change has no "afterwards", and the files are outside of it

- `connect.ts` calls `files.keep()` and `files.remove()` after the store's commit. A crash in between leaves a kept
  record with a file that is still staged, or a removed record's file for good.
- `Transaction.#takeFiles` asks `files.staged()` within the store's transaction, but the file store is no part of
  it. It notes a file as kept also for an action's parameter (`isRecord === false`), which no record holds.
- `memoryFiles` reads `Temporal.Now` for `uploadedAt`: a third clock.
- A handler or a rule has no way to do something once the change is certain (to send a mail). What it does itself,
  it does before the commit, which may still fail.

### F9. A client's request can throw, and the refusals have no order

- `answer()` (`wire/answer.ts`) catches only `WireError`; what the engine throws as a plain `Error` (F3; `move` on an
  entity without an order; a search on an entity without `search`) leaves it as an exception. `DESIGN.md`: "So nothing
  a client sends throws".
- A `WireError` is answered as `invalid`, the refusal a form shows at its fields: a wrong request is not the user's
  mistake.
- `Transaction.run` reads and checks the parameters before it asks whether the record is there and whether the user
  may; `update` asks the other way round. So who may not run an action learns what its parameters are checked by.

### F10. Nothing follows the description over time

- `InstalledDomain` is `unknown`, and `domainToJson` writes no format number: what a later version of this package
  wrote differently cannot be told from a damaged file.
- `changesOf` never says what needs a look at the rows: a field that is required or unique now, a choice with fewer
  values, a new required field without a default.
- A field added to or taken from a group, a list's parts or a state is not reported.

### F11. Only the store in memory shows that the port can be answered

- The one other store is in the boxroom, unused. What it needed is not in the port: one database function that
  writes the query, a collation, version checks at the write, table constraints for `unique`, `required` and the
  relations' targets.
- The port's form (reads and writes one by one, awaited, within a function) fits a store that is beside its database.
  The boxroom's store was not, so it collected the changes and sent them at the end: "what is read is not one
  moment's".

### F12. `DESIGN.md` says what the code does not do, and smaller things

- A state: "a list is filtered by it"; `oneOf` is no stored kind. "Many to many is always a `link`"; a stored
  `belongsTo(…, { multiple: true })` is accepted. "Without a `sort`: an entity's own order, else its `sort`"; the
  engine sorts by the `sort`, by the place among equals. "With test cases both have to pass"; there are none.
- `checkName` accepts `constructor`, `toString`, `valueOf`: names of `Object.prototype`, in tables that are plain
  objects (`checks` by `Object.fromEntries`).
- `Data` and `Records` take any entity (`E extends AnyEntity`), also one of another model. `Engine` has no type
  argument for the codes.
- `fileUrl` reads the whole record and only a top-level field.
- `Transaction.#checkValues` runs `checkFields`, then `checkRecord`, which runs it again.
- `package.json`: `engines.node >= 26` with `@types/node ^24`. `README.md`: `npm install domain-spec`, of a package
  that is never published under this name.

## The design afterwards

Ten sentences that hold when the plan is done. Each step says which one it brings.

1. A condition is written in the short forms and read in one form, the checked one. `checkCondition` is the only code
   that reads the short forms; it refuses what is wrong, where the condition is defined or asked.
2. The description's conditions are data in the checked form: the formulas' `where`, the filters, the choices, an
   action's `when`.
3. A store answers a whole query: the rows a test holds for, in an order, a page of them, their number, and more
   values per row. Tests and values reach over relations, count other records and ask for the existence of others.
   One function, `answerQuery`, is the meaning of every query; `storeContract` asks the cases.
4. The engine plans and the store answers. No condition is evaluated a second way, and no list is filtered, sorted
   or counted in the engine.
5. Who sees what is one table of three readings (step A4).
6. How values compare is one table (step A3), part of the store's port.
7. A store's transaction is serializable. One that cannot end beside another fails with `StoreConflict`, and the
   backend runs it again.
8. The day, the time zone and the clock are the backend's; the description has none of them.
9. A file's upload is a row of the store, so a file is kept or dropped with its record.
10. Nothing a client sends throws; a refusal has one order.

## Decided

- Access stays functions: asked once per request, each gives yes, no or a condition, which the store answers.
  ```ts
  allow(meeting, { read: ({ user }) => ({ board: { in: user.boards } }) });
  ```
- A restricted field in a named filter, a choice's condition and a `when` is read as the user sees it: who does not
  see it asks by an empty value. The same answer as for the user's own `where` (step A4's table).
- The time zone is a backend's setting, with the clock; the description has neither (step A7).
  ```ts
  connect(engine, { store, files, timeZone: 'Europe/Berlin' });
  ```
- An action's `when` is a condition (step A2). A check of several fields and a `derived` formula stay functions: they
  compute, which a condition cannot say. A backend in another language writes them itself, by their names.
- Two texts are the same when their folds are (no case, no accents): for equality, `in`, `unique`, `contains` and
  the search. The order is the locale's collation. Ids and the names of choices and states are compared exactly
  (step A3's table).
- A store answers a whole query. One that cannot work a query out itself calls `answerQuery` over its rows; the
  engine has no second way.
- `update` takes a version or none. Without one the last change counts.
- `@types/node` gets the major version of `engines.node`.
- Part B is not part of this run. B2 also needs the user to name its package and to allow its dependency.

## Part A: restructure

### A1. The checked form of a condition and of a query

Done.

Brings sentence 1 and 2. Fixes F3.

Add `src/main/api/checked.ts` (types, exported by the main entry):

```ts
/** A condition as everything but the builders reads it: checked against the domain, one form per thing. */
type CheckedCondition =
  | {
    readonly kind: 'compare';
    readonly path: string;
    readonly operator: CheckedOperator;
    readonly with: CheckedOperand;
  }
  | { readonly kind: 'empty'; readonly path: string }
  /** A named filter of the entity with its value: only in a query. */
  | { readonly kind: 'filter'; readonly name: string; readonly given: unknown }
  | { readonly kind: 'exists'; readonly entity: string; readonly where: CheckedCondition }
  | { readonly kind: 'not'; readonly condition: CheckedCondition }
  | { readonly kind: 'and' | 'or'; readonly conditions: readonly CheckedCondition[] };

type CheckedOperator = 'equals' | 'contains' | 'atLeast' | 'atMost';

type CheckedOperand =
  /** Values of the path's type, as a record has them (a day is a `Temporal.PlainDate`): one, or those of `in`. */
  | { readonly kind: 'values'; readonly values: readonly unknown[] }
  /** A field of the record the condition is asked for (`own`) or of the record that is edited (`from`). */
  | { readonly kind: 'ref'; readonly ref: 'own' | 'from'; readonly path: string }
  /** A filter's value. */
  | { readonly kind: 'given' }
  | { readonly kind: 'today' };

type CheckedSortKey = { readonly path: string; readonly direction: 'asc' | 'desc' };

type CheckedInclude = { readonly [relation: string]: CheckedInclude };

/** A query as it is answered: all of it there, all of it checked. */
type CheckedQuery = {
  readonly entity: string;
  /** `and` of none: every record. */
  readonly where: CheckedCondition;
  /** The words that are searched; none: no search. */
  readonly search: readonly string[];
  /** The query's sort, else the entity's. */
  readonly sort: readonly CheckedSortKey[];
  readonly page?: { readonly offset: number; readonly limit: number };
  readonly include: CheckedInclude;
};

/** Where a condition is written, so what it may use. */
type ConditionScope = {
  readonly refs: readonly ('own' | 'given' | 'from' | 'today')[];
  /** The entity `from` reads: a choice's edited record. */
  readonly from?: string;
  readonly exists: boolean;
  /** Whether a filter's name may be asked like a field: in a query. */
  readonly filters: boolean;
};
```

Add `src/main/reading/check-condition.ts`:

```ts
/** What is wrong with a condition or a query: the mistake of who wrote it, not of a user. */
class QueryError extends Error {
  constructor(readonly code: QueryErrorCode, readonly at: string, message: string);
}

type QueryErrorCode = 'path' | 'operator' | 'value' | 'reference' | 'exists' | 'search' | 'sort' | 'page' | 'include';

const conditionOperators = ['empty', 'in', 'not', 'contains', 'min', 'max'] as const;

/** A value as it was written, read as one of the field: a record's value as it is, JSON by the wire. */
type OperandReader = (field: FieldData, written: unknown, at: string) => unknown;

function checkCondition(
  domain: Pick<DomainData, 'model' | 'formulas' | 'filters'>,
  entity: string,
  written: unknown,
  scope: ConditionScope,
  read?: OperandReader,
): CheckedCondition;

function checkQuery(domain: DomainData, entity: string, query: AnyQuery, read?: OperandReader): CheckedQuery;
```

- `QueryError`, `checkCondition`, `checkQuery` and `conditionOperators` are exported by `domain-spec/reading`;
  `QueryError` also by `domain-spec/engine` and `domain-spec/wire`.
- The default `read` takes a value as it is and throws a `QueryError` (`value`) for one that is not of the field's
  kind: a text kind a string, `number` a finite number, `boolean`, a choice and a state one of their names,
  `belongsTo` and `id` a string, `date` a `Temporal.PlainDate`, `time` a `PlainTime`, `instant` an `Instant`,
  `dateTime` a `PlainDateTime`, with a zone a `ZonedDateTime`.

What `checkCondition` turns into what:

| Written                                                  | Checked                                                              |
| -------------------------------------------------------- | -------------------------------------------------------------------- |
| `{ a: x, b: y }`                                         | `and` of each (one field: the condition itself; none: `and` of none) |
| `{ name: value }`                                        | `compare`, `equals`, `values: [value]`                               |
| `{ name: { in: [a, b] } }`                               | `compare`, `equals`, `values: [a, b]`                                |
| `{ name: { not: value } }`                               | `not` of `compare`, `equals`                                         |
| `{ name: { empty: true } }` / `false`                    | `empty` / `not` of `empty`                                           |
| `{ name: { contains: text } }`                           | `compare`, `contains`                                                |
| `{ size: { min: a, max: b } }`                           | `and` of `atLeast` and `atMost` (one of them: that one)              |
| `{ board: own('board') }`, `from('…')`, `given`, `today` | `compare` with that operand                                          |
| `{ attendee: id }`, `attendee` a filter                  | `filter` with `given`                                                |
| `exists(e, where)`                                       | `exists`, its `where` checked for `e` with the same scope            |
| `and()`, `or()`, `not()`                                 | the same, each part checked                                          |

What it refuses, each as a `QueryError`:

- `path`: no field at the path; a path into a list's parts; a path that a function works out (a `derived` or `provided`
  field, also one a `through` leads over: `isQueryable`); a `password` field.
- `operator`: a name that is no operator; two operators but `min` with `max`; `contains` on what is no text kind;
  `min` or `max` on what is no number, day or time; `contains`, `min` or `max` on a field of several values; anything
  but `empty` on a group, a file or a list.
- `value`: an operand that is not of the path's kind (the element's, for a field of several values); `in` without a
  list; `empty` without a boolean; a filter's value that is not of its `type`.
- `reference`: one the scope does not have; a path of it that does not exist; a reference as a limit, but `today`;
  `today` for a field that is no `date`, `dateTime` or `instant`.
- `exists`: where the scope has none.

What `checkQuery` adds: `search` as its words (trimmed, split at white space; with words and no `search` of the entity:
`search`), the sort (`orderOf`; each path as in a condition, and no group, list or file: `sort`), the page (whole
numbers, `offset >= 0`, `limit >= 1`: `page`), the include (each name a relation of its entity: `include`).

The scopes:

| Where                                                 | `refs`                  | `exists` | `filters` |
| ----------------------------------------------------- | ----------------------- | -------- | --------- |
| a formula's `where`                                   | `today`                 | yes      | no        |
| a named filter                                        | `own`, `given`, `today` | yes      | no        |
| a choice's condition                                  | `own`, `from`, `today`  | yes      | no        |
| an action's `when` (A2)                               | `own`, `today`          | yes      | no        |
| an access answer                                      | `own`, `today`          | yes      | no        |
| a query's `where` (a user's, the engine's own code's) | `today`                 | no       | yes       |

Change:

- `api/domain.ts`: in `DomainData`, the conditions are checked ones: a formula's `where?: CheckedCondition`, a filter's
  `condition: CheckedCondition`, `choices: Record<entity, Record<field, CheckedCondition>>`. The builders' results
  (`FilterDefinition`, `ChoicesDefinition`, the formulas) keep the written form; `DomainData` gets types of its own
  for the checked ones (`DomainFilter`, `DomainFormula`).
- `dsl/domain.ts`: `defineDomain` checks every written condition with `checkCondition` and keeps the result. Its own
  `checkQueries`, `fieldsIn`, `checkCondition` and `isRef` go. The formulas are needed to check a path, so the order
  is: the formulas without their `where`, then every condition.
- `engine/evaluate.ts`, `engine/stored.ts`, `engine/rights.ts`, `engine/transaction.ts`: they read `CheckedCondition`.
  `fits.ts` becomes one function of a value, an operator and the operand's values. Every `isRef`, `namesIn`,
  `valuesIn`, `namesFrom` reads the checked form. No throw for a wrong condition is left in them. Keep this short:
  step A5 replaces most of it.
- `engine/reader.ts`: `find` and `choices` start with `checkQuery`; `#asked` and the throw in `#searchOf` go.
- `engine/rights.ts`: an access answer that is a condition is checked once per request with the scope above.
- `wire/codec.ts`: `conditionFromJson` reads the JSON tree and calls `checkCondition` with a reader that reads each
  operand by its field (`readValue` of `singleOf(field)`; a problem is a `QueryError` `value`). `operators` goes
  (`conditionOperators`). `wire/asked.ts` keeps the checks of the JSON's shape and calls `checkQuery` for the rest.
- `wire/domain-json.ts`: writes the checked conditions as they are.
- `reading/paths.ts` and `engine/stored.ts`: one `idField`, in `reading/paths.ts`. One `plain` for `wire/`.

Tests: `src/test/checked.test.ts`: every row of the two tables, every refusal, every scope; the description's tests
for what `defineDomain` refuses stay green with the new messages.

Consumers: none (`app-kit` reads a filter's `type`, not its condition).

Done when: `grep -rn "limitNames\|isRef\|namesIn\|valuesIn\|namesFrom" src/main` finds nothing outside
`check-condition.ts`.

### A2. An action's `when` is a condition

Done.

Brings sentence 2. Fixes F7.

```ts
const cancel = action(meeting, 'cancel', { when: { status: 'planned' } });
const approveMinutes = action(meeting, 'approveMinutes', { when: { status: 'held', 'status.minutes': 'draft' } });
```

- `dsl/domain-for.ts`: `when?: WhereTree<WhereOf<M, E> | Existence>` in place of the function. `api/domain.ts`: in
  `DomainData`, `when?: CheckedCondition`. `defineDomain` checks it (scope: A1's table).
- `Path<M, E>` has the inner fields of what has them (`OwnPath`, `api/entity.ts`). Where a state's are missing
  (`status.minutes`), they are added to the type.
- `engine/reader.ts` (`#can`, `isPossible`) and `engine/transaction.ts` (`run`): the `when` is asked like every
  condition, of the record. Who reads it: step A4's table.
- `wire/domain-json.ts`: the `when` is data; its comment no longer names it as a function.

Tests: the actions' tests of today; one for a `when` with `exists()`; `domainToJson` writes the `when`.

Consumers: `board-manager-next/src/main/domain/actions.ts` (three `when`), `src/test/board-manager.ts` (three).

### A3. The store's query, and what it means

Done.

Brings sentence 3 and 6. Fixes F5, prepares F1. Nothing of the engine uses it yet.

Add `src/main/api/store-query.ts` (types, exported by `domain-spec/engine`):

```ts
/** How the values of a kind compare: the table below. */
type StoreType =
  | 'text'
  | 'key'
  | 'number'
  | 'boolean'
  | 'date'
  | 'time'
  | 'dateTime'
  | 'instant'
  | 'zonedDateTime'
  /** A choice, or a state by its name. */
  | { readonly rank: readonly string[] }
  /** A group, a file, a list: only asked whether it is empty, and given as it is. */
  | 'json';

/** What is read of a row: none, one or several values. */
type StoreValue =
  | { readonly kind: 'id' }
  /** The value at a path within the row's `values`: `['title']`, `['address', 'city']`, `['status', 'is']`. */
  | { readonly kind: 'field'; readonly path: readonly string[]; readonly type: StoreType; readonly many: boolean }
  /** A value of the rows of `entity` whose ids `by` gives; with a `where`, only of those it holds for. */
  | {
    readonly kind: 'related';
    readonly by: StoreValue;
    readonly entity: string;
    readonly value: StoreValue;
    readonly where?: StoreTest;
  }
  /** Of the rows of `entity` for which `where` holds: how many, or of their `of` values the sum, … */
  | {
    readonly kind: 'others';
    readonly entity: string;
    readonly where: StoreTest;
    readonly take: 'count' | 'sum' | 'min' | 'max' | 'first' | 'collect';
    readonly of?: StoreValue;
    /** For `first` and `collect`: their order. */
    readonly sort?: readonly StoreSortKey[];
  }
  /** The value where the test holds for the row, else none. */
  | { readonly kind: 'guarded'; readonly where: StoreTest; readonly value: StoreValue };

type StoreOperand =
  /** Values in their stored form (JSON), of the type of the value they are compared with. */
  | { readonly kind: 'constant'; readonly values: readonly unknown[] }
  /** A value of a row around: `up` 0 the row the test is asked for, 1 the row around its `exists`, `others` … */
  | { readonly kind: 'outer'; readonly up: number; readonly value: StoreValue };

type StoreTest =
  | {
    readonly kind: 'compare';
    readonly value: StoreValue;
    readonly operator: 'equals' | 'contains' | 'atLeast' | 'atMost' | 'under';
    readonly with: StoreOperand;
  }
  | { readonly kind: 'empty'; readonly value: StoreValue }
  | { readonly kind: 'exists'; readonly entity: string; readonly where: StoreTest }
  | { readonly kind: 'not'; readonly test: StoreTest }
  | { readonly kind: 'and' | 'or'; readonly tests: readonly StoreTest[] };

type StoreSortKey = { readonly value: StoreValue; readonly direction: 'asc' | 'desc' };

type StoreQuery = {
  readonly entity: string;
  /** None: every row. */
  readonly where?: StoreTest;
  readonly sort?: readonly StoreSortKey[];
  readonly page?: { readonly offset: number; readonly limit: number };
  /** More to work out per row, by a name: a value, or whether a test holds. */
  readonly select?: Readonly<Record<string, StoreValue | StoreTest>>;
  /** Whether the answer has the number of rows the `where` holds for, whatever the page. */
  readonly total?: boolean;
};

type StoreAnswerRow = { readonly row: StoredRow; readonly selected: Readonly<Record<string, unknown>> };

type StoreAnswer = { readonly rows: readonly StoreAnswerRow[]; readonly total?: number };
```

The meaning, to be written into `DESIGN.md` as it is here:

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

How the types compare:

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

Add `src/main/engine/texts.ts`:

```ts
/** A text without case and accents: two texts are the same when their folds are. */
function foldText(text: string): string;

type TextRules = { readonly fold: (text: string) => string; readonly compare: (a: string, b: string) => number };

/** The rules of texts in a locale, `en` by default. */
function textRules(locale?: string): TextRules;
```

Add `src/main/engine/reference.ts`:

```ts
/** All rows of an entity, in any order. */
type RowSource = (entity: string) => readonly StoredRow[];

/** The answer to a query over rows: what every store answers, and how one without queries of its own does it. */
function answerQuery(source: RowSource, query: StoreQuery, rules?: TextRules): StoreAnswer;

/** Whether two lists of values of a type are so to each other: the table of the types. */
function fitsTest(
  type: StoreType,
  values: readonly unknown[],
  operator: 'equals' | 'contains' | 'atLeast' | 'atMost' | 'under',
  others: readonly unknown[],
  rules?: TextRules,
): boolean;

function typeOf(value: StoreValue): StoreType;

function isMany(value: StoreValue): boolean;
```

- It reads the stored (JSON) values itself: a day by `Temporal.PlainDate.from`, and so on, each once per text
  (`Map.getOrInsertComputed`).
- Exported by `domain-spec/engine`: all of the above, and the types.
- Its tests are its definition: `src/test/engine/reference.test.ts`, a case per line of the meaning above and per cell
  of the table, over a few rows written by hand. Among them: "Müller", "muller" and "MÜLLER" are equal; a composed
  and a decomposed "é" are; "a2" is before "a10"; `false` is not none; `…T10:00:00.5Z` is after `…T10:00:00Z`; a
  zoned time is compared by its instant; `not` of `equals` holds for none; `up` 0, 1 and 2.

Change `reading/read.ts`: a text kind's value is read in the form NFC (`normalize('NFC')`), so it is stored so.

Done when: the new tests pass; no file of `src/main` but these three imports them.

### A4. The engine plans

Done.

Brings sentence 4 and 5. Fixes F4. Still beside the engine of today.

Add `src/main/engine/plan.ts`: a class `Planner`, made per request.

```ts
type Moment = { readonly now: Temporal.Instant; readonly today: Temporal.PlainDate; readonly timeZone: string };

/** Who reads: the three readings of the table below. */
type Reading = 'engine' | 'described' | 'asked';

class Planner {
  constructor(engine: AnyEngine, moment: Moment, rights?: UserRights);

  /** A checked condition as a store's test, asked for a row of the entity. */
  test(entity: string, condition: CheckedCondition, reading: Reading, refs?: Refs): StoreTest;

  /** What is at a path of the entity's rows. */
  value(entity: string, path: string, reading: Reading): StoreValue;

  /** A list: the query's `where`, search and sort, the user's read right, the page, the total. */
  list(query: CheckedQuery): StoreQuery;

  /** What a record needs beside its row: the formulas' values, what the user sees of it, what the user can. */
  selection(entity: string): NonNullable<StoreQuery['select']>;
}
```

- `Refs`: `given` (a filter's value), `from` (the edited record's values and its entity), and `without` (an entity and
  an id, see below). Until step A7, `connect` makes the `Moment` from `domain.today()` and `domain.timeZone`.
- A plan is data: `JSON.stringify` of it is the test's snapshot.

Who reads what, the one table:

| Read by                                                                                       | The records          | A restricted field  |
| --------------------------------------------------------------------------------------------- | -------------------- | ------------------- |
| `engine`: a formula, an access answer, a rule, a handler, a provider, the engine's own checks | all                  | always              |
| `described`: a named filter, a choice's condition, an action's `when`                         | all                  | as the user sees it |
| `asked`: a user's `where`, `sort`, search and `include`, the fields of a record a user gets   | those the user reads | as the user sees it |

- "As the user sees it": the field's `read` answer for the user. No: the value is none. Yes: it is read. A
  condition: `guarded` by its test.
- "Those the user reads", over a relation: the `related` gets the target's read right as its `where`. Not for a
  field among the target's `openFields`.
- A reading without a user (the engine's own code): everything.
- The engine's code (`tx`) plans a query's `where` as `engine`.

A path as a value (`Planner.value`), by its first name:

- `id`: `{ kind: 'id' }`.
- A stored field: `field`, with its type (a text kind but `password`: `text`; `belongsTo`: `key`; a choice: its
  `rank`; `dateTime` with a zone: `zonedDateTime`; a group, a file, a list: `json`; else its kind) and `many`.
  - A state: `['status', 'is']` with the `rank` of its names. With a rest: `['status', rest]`, the inner field's
    type.
  - A group or a file with a rest: the path's names, the inner field's type.
  - A relation with a rest: `related` by the field, the target's value at the rest.
- A computed field, by its formula:
  - `count`, `sum`, `min`, `max`, `first`, `collect`: `others` of the formula's entity; its `where` is `and` of
    "`by` equals the id of the row around" (`outer`, `up` 1) and the formula's `where` (`engine`); `of` the value at
    the formula's `of` (`engine`); for `first` and `collect` the `sort` of the others' entity.
  - `through`: the value at its path (`engine`).
  - With a rest (a computed relation): `related` by that value.
- Then the guard of a restricted field, by the reading.

A condition as a test (`Planner.test`):

- `compare`: the path's value, the operator, the operand:
  - `values`: `constant`, each as JSON (`valueToJson` of the single field).
  - `ref` `own`: `outer` with the path's value, `up` as deep as the condition is within `exists`.
  - `ref` `from`, `given`: `constant`, from `refs`; a `from` path over a relation is read first (the engine's `get`).
  - `today`: for a `date` the day. For a `dateTime` the day's start, for an `instant` and a zoned time the day's
    start in the backend's zone; `atMost today` becomes `under` the next day's start, so the whole day counts.
- `empty`, `not`, `and`, `or`: the same.
- `exists`: `exists`, its `where` for its entity, one deeper.
- `filter`: the filter's condition as `described`, with its `given`.
- With `refs.without`: every `exists` and `others` over that entity also has "its id is not that one". Keep the rule
  of `Evaluator.without`: a record that is edited does not count against its own choices.

A right as a test: every rule of `engine/rights.ts` stays (an answer per right, `write` for the three changes, `as`,
`openFields`, a field's `read` and `write`); only how it is answered changes.

- An answer `true`: `and` of none. `false`: `or` of none. A condition: its test (`engine`).
- `as`: `exists` of the related entity, "its id equals the field of the row around" and that entity's right.
- Every right but `read` holds only where `read` does (`may`'s rule of today).

`Planner.list`: `where` is `and` of the query's (`asked`), the search (`and` over the words of `or` over the
entity's search paths of `contains`, `asked`) and the read right; `sort` the query's keys (`asked`); the page;
`total: true`; `select` as below.

`Planner.selection`, the names in `selected`:

- `value:<field>`: every computed field with a formula a store works out (not `derived`, not `provided`).
- `sees:<field>`: every restricted field whose `read` answer for the user is a condition.
- `can:update`, `can:remove`, `can:<action>`: the right, for an action `and` its `when` (`described`).
- `locked:<field>`: every field whose `write` answer for the user is a condition.
- What is yes or no for every record is not selected: the engine knows it.

Add to `dsl/domain.ts` (`defineDomain`): a computed field that is not `restricted` must not read a restricted field:
not as a formula's `of`, not on a `through` path, not in a formula's `where`. Message: `The formula "total" of "team"
reads the restricted "employee.salary": it has to be restricted too.`

Tests: `src/test/engine/plan.test.ts`: for the board manager's domain and each of its three kinds of users, the plan of
some lists as a snapshot, and each plan answered by `answerQuery` over the seed gives the records the engine of today
gives (`dataFor(user).find`). `src/test/domain.test.ts`: the new refusal.

Consumers: none known (`src/test/staff.test.ts` has a restricted field and no formula). A domain the check refuses
gets `restricted` at that computed field.

### A5. The switch

Done.

Brings sentence 3 and 4. Fixes F1 and F11's first half. The largest step: the engine reads through the plan, the old
form of the port goes.

`api/store.ts`, the port:

```ts
type StoreReader = {
  /** The answer to a query, as `answerQuery` gives it. */
  rows(query: StoreQuery): Promise<StoreAnswer>;
};

type StoreTransaction = StoreReader & {
  /** Writes a row, new or in the place of the one with its id. */
  put(entity: string, row: StoredRow): Promise<void>;
  delete(entity: string, id: string): Promise<void>;
};

type Store = {
  /** Reads of one moment: no change of another transaction shows between two of them. */
  read<R>(run: (reader: StoreReader) => Promise<R>): Promise<R>;
  /** Reads and writes, all of them or none; a read sees the writes before it. More: step A6. */
  transaction<R>(run: (transaction: StoreTransaction) => Promise<R>): Promise<R>;
};
```

- `StoredWhere`, `StoredCondition`, `StoredSort`, `StoredQuery`, `get` and `count` go. `StoredRow` stays.
- A store is beside its database: its reads and writes within `run` are awaited one by one. A database reached per
  request over HTTP is no store; there the backend is on the server and the views reach it by `domain-spec/wire`.
  This sentence goes into `DESIGN.md`.

Change:

- `engine/memory-store.ts`: `rows` is `answerQuery` over its tables, made with `memoryStore(model, { locale? })`.
  `read` works on the tables as they are at its start (a transaction changes a copy, so they are one moment's). The
  index of who points where may stay, as a faster source for `others` and `exists` of "a relation equals the id
  around"; without it the answers are the same.
- `engine/rows.ts`: the reads of one request or transaction: `rows(query)` with the answer kept by
  `JSON.stringify(query)` until the next write of that entity or of one the query reads; `byIds(entity, ids)` asked
  together within a microtask, as `get` is today. `put`, `delete`. `rowOf`, `storedOf` and `storedFieldsOf` move
  here.
- `engine/reader.ts`:
  - `find`: `checkQuery`, `Planner.list`, one `rows`, then a record per answered row. The second way (filter, sort
    and page in the engine) goes, with `pageOf`.
  - `get`, `existing`: the same with "the id equals".
  - `choices`: a list of the target: its search and page, the choice's condition (`described`, with `from` and
    `without`), the read right or the open fields. One query.
  - `include`: per included relation one `byIds` of the target with its selection; a record the user may not read
    is `hidden`, as today.
  - A record: the row's values read, the computed values from `selected` (read by their field), a restricted field
    the user does not see hidden, `derived` worked out from the view when read, `provided` as today, `can` from
    `selected` and from what is yes or no for every record.
- `engine/evaluate.ts`: what is left is the record's view (the lazy values, `derived`, `HIDDEN`). `matches`, `holds`,
  `valueAt`, `#ofOthers`, `#through`, `#candidates`, `sorted`, `checkQueryable` go. Rename the file to
  `engine/record-view.ts`.
- `engine/rights.ts`: `UserRights` gives the answers and their tests to the planner. Whether a right holds for a
  row is a `rows` query of that row with the test selected. `mayCreateLike` keeps its guess from the values a list's
  `where` fixes: a comparison of a known value by `fitsTest`, an unknown one counts as possible, an `exists` and an
  `as` are asked of the store with the known values as constants.
- `engine/transaction.ts`: every question is a query.
  - `#isTaken`: one row with an equal value and another id (`page` of one row).
  - `#missing`: the target's row, with the read right or the open fields.
  - `#pointersTo`: per relation field that has the entity as its target, the rows that point to the id. A relation
    may be within a group, a list's parts or a state (`checkInner` refuses none): those paths are asked the same way.
  - `#checkRights`, `#checkChoices`, `#allowed`, the `when`: the row with the test selected.
  - `#endOf`, `#siblingsOf`: a query sorted by `position`.
  - `#checkValues`: `checkFields` once.
- `engine/store-contract.ts`: rewritten for the new port. Two entities (a thing, and a part that belongs to a
  thing); the cases of `reference.test.ts` asked of the store and compared with `answerQuery`; a page with its
  total; `select`; a transaction that throws changes nothing; a read sees the writes before it; a `read` is one
  moment's.
- `engine/index.ts`: `isCompared`, `matches`, `sorted` go; `answerQuery`, `fitsTest`, `typeOf`, `isMany`,
  `foldText`, `textRules` and the query's types come.
- Remove: `engine/fits.ts`, `engine/stored.ts`; `engine/each.ts` if nothing uses it. `reading/compare.ts` keeps
  `isPlain`, `isBlank` and `sameValue` (the views compare a form's values with them); `compareValues` and its
  collator go.

Tests: every test of today stays and passes, but where step A3's table changes an answer (equal texts by their
folds, also for `unique`): those are changed with a line in the step's report. New: `src/test/engine/queries.test.ts`
counts the store's queries: a list of meetings with their computed values and rights is one `rows`, with one
include two.

Done when: `grep -rn "rows.all\|filterBy\|pageOf" src/main/engine` finds nothing.

### A6. Two changes at once

Done.

Brings sentence 7. Fixes F2.

- The port's text for `transaction`, in `api/store.ts` and `DESIGN.md`: "Serializable: what it reads and writes is as
  if the transactions ran one after the other. A store that cannot end one so throws a `StoreConflict`, from any call
  within it or at its end, and has changed nothing. It does not run it again itself."
- Add `src/main/engine/store-conflict.ts`: `class StoreConflict extends Error`, exported by `domain-spec/engine`.
- `engine/connect.ts`: `changed()` and `Backend.transaction` run the whole function again on a `StoreConflict`, with a
  new `Transaction`, at most `TRANSACTION_TRIES = 3` times; then the write is refused as `{ kind: 'conflict' }`, and
  `Backend.transaction` throws the `StoreConflict`.
- So a handler, a rule and the function of `Backend.transaction` may run more than once for one change. They change
  nothing but through `tx`. This sentence goes into `DESIGN.md` and into the TSDoc of `handle`, the rules and
  `Backend.transaction`. What has to happen once the change is certain: step B1.
- `update` without a `version`: the last change counts (see "Decided"). With one, the check of
  today, now safe.
- `engine/store-contract.ts`, two cases of two transactions at once, each run by a helper that runs again on a
  `StoreConflict`:
  - Both count the rows with a name, pause for a few tasks, and write one if there is none: one row afterwards.
  - Both read one row, pause, and write it with its number one higher: two higher afterwards.
- `memoryStore` passes as it is (one after the other).

Tests: `src/test/engine/concurrency.test.ts`: a store around `memoryStore` that throws a `StoreConflict` at the first
end of every transaction: every write of the board manager's tests still gives its result, the handlers ran twice; a
store that always throws: `conflict`.

### A7. The day, the time zone and the clock are the backend's

Done.

Brings sentence 8. Fixes F6.

```ts
const backend = connect(engine, { store, files, timeZone: 'Europe/Berlin' });
const backend = inMemory(engine, {
  seed,
  timeZone: 'Europe/Berlin',
  clock: () => Temporal.Instant.from('2027-01-10T08:00Z'),
});

const { today, timeZone } = await data.about();
```

- `dsl/domain.ts`, `api/domain.ts`: `defineDomain` takes no `timeZone`; `DomainData` has neither `timeZone` nor
  `today`.
- `engine/connect.ts`: `connect(engine, { store, files, timeZone, clock? })`. `timeZone` is checked when it is given
  (an unknown one throws a `RangeError`); `clock: () => Temporal.Instant`, `Temporal.Now.instant` by default.
  `inMemory` takes both too, and `locale` for its store.
- A `Moment` (step A4) is made once per request and once per try of a transaction, and is the only source of the
  day and the time in it: the planner's `today`, `#startOf`, a file's `uploadedAt`, a row's new place in time.
  `grep -rn "Temporal.Now" src/main` finds only the default clock.
- `api/data.ts`: `Data.about(signal?): Promise<{ readonly timeZone: string; readonly today: Temporal.PlainDate }>`.
  Not on `Records`: a handler gets `today` in its data (`HandlerData`, the rules' data), the moment's.
- `wire/`: a request `{ call: 'about' }`; `remoteData` and `answer` carry it (the day as its text).
- `reading/fields.ts`: `startOf(field, today: Temporal.PlainDate)`, a value, not a function.
- `wire/domain-json.ts`: no time zone.

Tests: every `vi.spyOn(Temporal.Now, …)` in `src/test` goes for a `clock`. New: a change that starts before midnight
has one day throughout (a clock that moves on with each call).

Consumers:

- `app-kit`: `react/entity-form.tsx` and `form/form-core.ts` (`startOf(field, data.domain.today)`): the day comes
  from `data.about()`, asked once per data provider and kept (a hook beside the forms' other hooks; a form waits for
  it like for its record).
- `board-manager-next`: `domain/domain.ts` (no `timeZone`), `app/demo-element.tsx` (`inMemory(…, { timeZone })`),
  `features/home/attention.tsx` and `upcoming.tsx` (`domain.today()`: the day of `about()`), `engine/seed.ts`.
- `src/test/board-manager.ts` and every test that makes a backend.

### A8. A file's upload is a row

Done.

Brings sentence 9. Fixes F8's files.

Add `src/main/engine/system.ts`:

- `systemModel`: the entities the engine keeps for itself, by names an app cannot use (they start with `_`). First
  one: `_upload`, with `name`, `type`, `size`, `uploadedAt`, `uploadedBy` and `state` (`staged`, `kept`, `dropped`).
  Its rows' ids are the files' ids.
- `storedModelOf(model): Model`: the model with the system's entities, for a store. `memoryStore` calls it; the
  port's text says a store keeps the rows of both. Exported by `domain-spec/engine`.

The file store's port, `api/store.ts`:

```ts
type FileStore = {
  /** Keeps a file's bytes under the id. */
  put(id: string, file: File, options?: UploadOptions): Promise<void>;
  /** Drops the bytes; an id that is not there is no error. */
  remove(ids: readonly string[]): Promise<void>;
  url(id: string): Promise<string | undefined>;
};
```

- `upload(file)`: an id (`crypto.randomUUID()`); a transaction writes the `_upload` row, `staged`, by the user, at the
  moment; then `files.put`. Where that fails, the row becomes `dropped` and the error is thrown on. The `FileValue`
  is made from the row.
- A save that takes a file (`Transaction.#takeFiles`): it reads the `_upload` row. None, `dropped`, or `staged` by
  another user: the problem of today. `staged`: the row becomes `kept`, in the same transaction, and the field's
  value is the row's (name, type, size, time, user), whatever the client sent.
- A file's value that goes (replaced, emptied, its record removed: `#noteDropped`): its row becomes `dropped`, in the
  same transaction.
- A file in an action's parameters stays `staged`; it is kept when the handler writes it into a record.
- `discard(files)`: the user's own `staged` rows become `dropped`.
- After the commit, `connect` calls `files.remove` for what the transaction dropped and deletes those rows. A
  failure there is left to the sweep.
- `Backend.sweep(options?: { readonly stagedFor?: Temporal.Duration }): Promise<number>`: removes the bytes and the
  rows of every `dropped` upload, and of every one that is `staged` longer than `stagedFor` (a day by default); the
  number removed. An app's server calls it now and then.
- `memoryFiles()`: the new port; it reads no clock.

Tests: `src/test/engine/files.test.ts`: a save that fails keeps the file staged; a file store that fails at `remove`
leaves a `dropped` row, which `sweep` clears; a file of another user is refused; a retried transaction (step A6)
keeps a file once.

Consumers: `board-manager-next` (`memoryFiles` is the same call); a file store of an app's own (none here).

### A9. Refusals: one order, and nothing a client sends throws

Done.

Brings sentence 10. Fixes F9.

- `api/data.ts`: a new refusal, `{ readonly kind: 'malformed'; readonly code: string; readonly at: string }`: what was
  asked is no request of this domain. The client's mistake, not the user's: a view shows a general error, no field's.
- `wire/answer.ts`: a `WireError` and a `QueryError` are answered as `malformed` (a `WireError`'s code: `shape`).
  Anything else still leaves it as an exception: a fault of the server.
- `wire/remote-data.ts`: a `malformed` answer to a read (`find`, `get`, `choices`, `about`) throws a `QueryError`; to
  a write it is the result.
- In the engine no plain `Error` is thrown for what a caller asked: `move` on an entity without an order and every
  other such place is a `QueryError`. In process a `QueryError` is thrown to the caller: there it is a programmer's
  mistake.
- The order, for `update`, `remove`, `move` and `run`, written into `DESIGN.md`:
  1. `malformed`: the request's shape, the names.
  2. `notFound`: the record is not there, or the user may not read it.
  3. `forbidden`: the user may not do this to it.
  4. `conflict`: the version is not the record's.
  5. `notPossible`: `state` (the `when` does not hold), `inUse`.
  6. `invalid`: the values or the parameters.
- `Transaction.run`: per record 2 to 5, then the parameters once. Today they are first.
- `create`: `forbidden` first where the user's `create` answer is no for every record; else `invalid`, then a right
  that depends on the values, which is asked of valid ones.

Tests: `src/test/wire.test.ts`: a list of wrong requests (each refusal of A1, a wrong shape per call, an unknown
entity, action and field, an unknown `call`), each answered `malformed` and none thrown.
`src/test/engine/writing.test.ts`: the order, a case per neighboring pair.

Consumers: `app-kit` where it shows a write's refusal (a `switch` over `WriteError['kind']` gets a case).

### A10. The description as JSON has a format

Done.

Fixes F10's first point.

- `wire/domain-json.ts`: `DOMAIN_FORMAT = 1`; `domainToJson` gives `{ format: 1, entities, formulas, search, filters,
  choices, checks, actions, errors, codes }`. A type `DomainJson` for it, in `api/upgrade.ts`.
- `api/upgrade.ts`: `InstalledDomain = DomainJson | undefined` (`undefined`: nothing is installed).
- `engine/upgrade.ts`: `changesOf` refuses a format it does not know: `The installed domain has the format 2; this
  version reads 1.` It reads the typed form, its own `isObject` checks stay for what a file may have lost.
- `formOf` is in `engine/upgrade.ts` and in `dsl/described.ts`, and they answer two questions. Two names:
  `storedFormOf` (`engine/upgrade.ts`: whether a field's values keep their form) and `stateFormOf`
  (`dsl/described.ts`: whether a field of one name is the same kind in two states).

Tests: `src/test/engine/upgrade.test.ts`: the format, an unknown one, none.

### A11. Smaller repairs

Done.

Fixes F12. Each with its test.

- `dsl/described.ts` (`checkName`): a name that `Object.prototype` has (`name in Object.prototype`) is refused. The
  description's tables are read by `Object.hasOwn` only.
- `dsl/entity.ts`: a stored `belongsTo` of several values is refused ("Many to many is a `link`."); a computed one
  stays.
- `api/data.ts`: the entity of every call of `Data` and `Records` is one of the model (`E extends M[keyof M]`).
- `api/engine.ts`: `Engine<M, X, A, U, C>`, `C` the domain's codes, so `reject` in a handler is typed through
  `defineEngine`.
- `fileUrl(entity, id, path)`: a path to a file field, also within a group; it reads only that value.
- `DESIGN.md`: every sentence of F12 and of F1 says what the code does. `README.md`: no `npm install`.
- `package.json`: `@types/node` at the major version of `engines.node` (26), then `npm install` in the root.

## Part B: extend

Not part of this run: each step is a later run of its own, started by the user.

### B1. What follows a change: jobs

Fixes F8's second half; step A6 needs it for everything that leaves the store.

```ts
const { job, perform } = engineFor<typeof domain, User>();

const meetingCanceled = job('meetingCanceled', { params: { meeting: refersTo(MeetingId, { required: true }) } });

handle(cancel, async ({ record, tx }) => {
  await tx.update(meeting, record.id, { status: { is: 'canceled' } });
  await tx.later(meetingCanceled, { meeting: record.id });
});

const sendMails = perform(meetingCanceled, async ({ params, transaction }) => {
  // The mail; `transaction` for what it writes down afterwards.
});

const engine = defineEngine({ domain, access, handlers, jobs: [sendMails] });

await backend.work({ limit: 20 });
```

- `job(name, { params })`: a job's name and the fields of its parameters. `perform(job, run)`: what carries it out.
  `defineEngine` takes `jobs` and refuses a `later()` of a job nobody performs, at the call.
- `Records.later(job, params)`: only on `tx`. It checks the parameters and writes a row of the system's entity
  `_job` (`name`, `params` as JSON text, `at`, `tries`, `state`: `waiting`, `failed`; `claimedUntil`, `error`) in the
  transaction: the job is there exactly when the change is.
- `Backend.work(options?: { limit?: number; tries?: number }): Promise<{ done: number; failed: number }>`:
  - One transaction claims up to `limit` (20) waiting rows that nobody holds, the oldest first: `claimedUntil` five
    minutes on.
  - Each is performed outside of any transaction; then its row is deleted. One that throws gets `tries` one higher
    and its `error`; after `tries` (5) it is `failed` and stays for a person to look at.
- A job is performed at least once: what it does has to bear a second time. This is its TSDoc's first sentence.
- An app's server calls `work()` after each write it answered, and on a timer.

Tests: `src/test/engine/jobs.test.ts`: a refused change leaves no job; a retried transaction one; two `work()` at once
perform each job once; a failing job ends as `failed`.

### B2. The proof: a store on PostgreSQL

Done. As the entry `domain-spec/postgres`, without a dependency, and with a lock per tenant in place of `serializable`:
`DESIGN.md`, "The store in PostgreSQL".

Fixes F11. A package of its own beside this one, private; its name and its one dependency (a PostgreSQL client)
are the user's to allow. `boxroom/domain-spec/supabase/` has a store on the former port, with its tables and its
upgrade: to read, not to copy.

- A table per entity of `storedModelOf(model)`: `id text primary key`, `version text`, `position double precision`,
  `values jsonb`, and `folds jsonb`: the folds of its text values, written by the store with `foldText`.
- A query is one statement, written from the `StoreQuery`: `related` and `others` as subqueries with the row around,
  `exists` as `exists`, a `guarded` as `case`, the constants as parameters, `select` as columns, the total as a
  window count. `text` is equal and contained by `folds`; ordered by a collation the install makes
  (`locale-u-ks-level1-kn-true`, ICU, not deterministic). The times are cast to their types.
- `transaction`: `serializable`; the database's serialization failure and deadlock (`40001`, `40P01`) are a
  `StoreConflict`. `read`: `repeatable read, read only`.
- Install and upgrade on `changesOf`; the installed `DomainJson` in a table of its own.
- `storeContract` is its test, against a database named by an environment variable; without it the tests are
  skipped. Then the board manager's engine tests run on both stores, by one list of store makers.
- What the contract finds that this plan's port cannot answer goes back to the user before the port is changed.

### B3. A provider per page

- `provide(entity, { field: ({ records, user, tx }) => values })`: one call for the records of a page, the values in
  their order (a list of the same length, else an `Error`). In place of the call per record: a provider that asks
  another system asks once.
- `engine/reader.ts`: after the page's rows are read, one call per provided field.

### B4. A move writes one row

- `Transaction.move`: the moved row's `position` becomes the middle of its two neighbors' (one neighbor: one more or
  less). Only where that is no number between them, all siblings are numbered anew, as today.
- No change of the port: `position` is a number, and its order is asked as before.

### B5. The upgrade looks at the rows

Fixes F10's second and third point.

- `api/upgrade.ts`:
  - A step `fill(name, value)`: a new required field without a default gets this value in the rows that are there.
    Without a default and without it, `changesOf` refuses.
  - `addField` gets `fill?: unknown`. A new change, `{ kind: 'narrowField'; entity; field; reason: 'required' |
    'unique' | 'values'; removed?: readonly string[] }`: a field that is required or unique now, or a choice or a
    state with fewer names.
  - A field within a group, a list's parts or a state is a field at a path (`meeting.address.zip`): `rename()`,
    `drop()`, `addField`, `dropField` and `renameField` take such a path.
- `engine/upgrade.ts`: `brokenRows(reader: StoreReader, model, changes): Promise<readonly BrokenRows[]>`
  (`{ entity, field, reason, count }`): per `narrowField`, how many rows do not fit, each a query of the port (empty
  values; a value another row has too: `others` of the same entity with an equal value and another id; a name that
  is gone). An upgrade with broken rows is not made.

## What the consumers change, in one list

| Step | `app-kit`                          | `board-manager-next`                                                                    |
| ---- | ---------------------------------- | --------------------------------------------------------------------------------------- |
| A2   |                                    | `domain/actions.ts`: three `when` as conditions                                         |
| A5   |                                    | texts that are equal by their folds, where a test relies on case                        |
| A7   | the forms' day from `data.about()` | no `timeZone` in the domain; `inMemory(…, { timeZone })`; the home's day from `about()` |
| A8   |                                    | a file store of its own, if any                                                         |
| A9   | a write's refusal `malformed`      |                                                                                         |
| A11  |                                    | `fileUrl` by a path (the same text for a top-level field)                               |
| B3   |                                    | a provider, if any                                                                      |

## The documents

- `DESIGN.md`, changed in the step that changes the code:
  - A1, A2: "Conditions": the short forms and the checked form; where a condition is refused.
  - A3 to A5: "The store": the port, the meaning of a query (the lists of step A3, as they are), the table of the
    types, a store beside its database, `answerQuery` for a store without queries.
  - A4: "Who sees what": the table of the three readings, in the place of the sentences about computed values.
  - A6: "Two changes at once".
  - A7: "The day and the clock". A8: "Files". A9: "Refusals", with the order.
  - What a function of the description is for a backend in another language: written by hand there, by its name.
    The sentence about test cases both have to pass goes.
- `AGENTS.md`: "The entries" (`domain-spec/engine`: `answerQuery`, `StoreConflict`, `storedModelOf`, the texts'
  rules; `domain-spec/reading`: `checkCondition`, `checkQuery`, `QueryError`), "The code" (the new files).
- `README.md`: the examples with `connect`'s time zone and a `when` as a condition.
