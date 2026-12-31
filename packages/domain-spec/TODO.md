# domain-spec: TODO

Open; nothing of it is decided.

- The store port: a store answers only conditions on stored own fields, all of which hold (`StoredQuery`). For anything
  else the engine loads every row of the entity, then filters, sorts and pages itself: a read right with `exists()`, a
  path through a relation, a computed field in `where` or `sort`, a search, a named filter, a restricted field.
  Formulas (`count`, `sum`) load all rows that point to a record, `choices` all of the target. Too slow for a database
  with many rows, and not what `DESIGN.md` says ("a database runs it within the query").
  - To decide: the port takes a condition as data, with `exists()`, paths, the rights' conditions and aggregates, and a
    store says what of it it answers itself.
- The store's transactions: the engine reads, then writes (a record's version, `unique`, a link's pair, the places), so
  it needs a store whose transactions are serializable. The port does not say so, and `storeContract` tests no two
  transactions at once.
- `storeContract`: no case for `where({ done: false })` with a row that has no such value, none for a sort by a field of
  several values.
- `changesOf`: a field added to or gone from a group, a list or a state, and a field that is `required` or `unique`
  now, are not reported. They need kinds of change of their own.
- `domainToJson`: its form has no version, so an installed domain of an older form is not told from one of now.
- Smaller:
  - `UserRights.may` asks a record's rights again for each of `can`'s entries.
  - `Transaction.#checkValues` runs `checkFields` twice.
  - `inUse` names the entity and the number of records that hold a record, also those the user may not read.
  - Without a `sort`, `DESIGN.md` says "an entity's own order, else its `sort`"; the engine sorts by `sort` first, the
    place among equals.
