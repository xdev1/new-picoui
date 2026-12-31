# A store in Supabase

A backend of `domain-spec`, its former entry `domain-spec/supabase`: kept, not used. Its imports name the
package's `src/main/` as they did there; its test is `../supabase.test.ts`.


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
## What was proven

- The store in Supabase keeps the store's contract and runs the board manager with the same records as the one in memory, against a
  real instance (`src/test/supabase.test.ts`): the queries, the changes with their rules, a conflict, a file.
- An upgrade there keeps the rows of a renamed entity and field, takes a dropped field and entity away, adds what is new, and
  cannot be run twice.
- Its tables refuse a unique value that somebody else took between the engine's question and its write, a row past the engine
  without a required value or to a record that is not there, and leave a row alone that was there before.
  - With the rights as policies, each of three users gets from the database what the engine alone gives, and who writes past
    the engine is refused.
  - A list of five meetings is 4 requests, one meeting 5. Not tried yet: a database far away.
