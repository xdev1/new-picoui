# domain-spec

`domain-spec`: the business of an app described in TypeScript: its entities, its actions and its rules, read by the views and by the
engine alike, and a backend in memory for demos and tests. No view and no look: `app-kit` makes the views of it.

- picoui's conventions apply (`../picoui/CONVENTIONS.md`).
- A workspace of the root, a package beside picoui's, built like them, with the root's version. Private (`"private": true`) and
  no part of a release (`scripts/release.ts`): never published under this name.
- Each entry in `exports` has three targets, in this order: `source` (this repository's packages, which set the condition),
  `types`, `default`. `npm run build` (the root's too) builds an entry each into `dist/`, and their type declarations into
  `dist/types/` (`tsconfig.types.json`). npm would ship `dist/` only.
- It imports nothing outside itself: no library, no picoui; only `domain-spec/disk` has Node's own modules. It loads on a server, too. A test checks it
  (`src/test/boundary.test.ts`).
- All decisions, and the board manager written with them: `DESIGN.md`.

## The entries

- `domain-spec`: what an app describes its business with, and the types of the data.
- `domain-spec/engine`: the engine's part (the handlers, the rules, the access, `defineEngine`), what runs it on a store (`connect`,
  the ports `Store` and `FileStore`, `StoreConflict`, `storeContract`, `fileStoreContract`), what a store's query means (`answerQuery`, `fitsTest`, the texts' rules
  `foldText` and `textRules`), what a store keeps the rows of (`storedModelOf`), the stores in memory (`inMemory`, `memoryStores`), and what changes for a backend from an
  installed domain to the one of now (`changesOf`, with the steps `rename` and `drop`). No view imports it.
- `domain-spec/reading`: what a kit of views reads a domain with (`app-kit`), and what checks a condition and a query
  (`checkCondition`, `checkQuery`, `QueryError`). No app needs it.
- `domain-spec/disk`: the contents of files in a folder of the server (`diskFiles`), and the answer at their addresses. See `DESIGN.md`,
  "The files on the disk".
- `domain-spec/s3`: the contents of files in a bucket of S3, or of a storage with its interface (`s3Files`). See `DESIGN.md`, "The files in
  S3".
- `domain-spec/file-system`: folders and files by their paths (`fileSystem`), on an app's own two entities and its data. It imports nothing of
  the engine. See `DESIGN.md`, "Folders and files by paths".
- `domain-spec/postgres`: one tenant's store in a PostgreSQL database (`postgresStore`) and its tables (`upgradePostgres`), on the app's
  own pool of connections. See `DESIGN.md`, "Tenants" and "The store in PostgreSQL".
- `domain-spec/wire`: the data provider's calls as JSON, between the views and a backend (`remoteData`, `answer`), and a domain
  as JSON (`domainToJson`). It imports nothing of the engine.

## The code

- `src/main/`: `api/` (the public types, a file per topic), `dsl/` (the builders; `described.ts`: what they refuse), `reading/` (the checks, `check-condition.ts`: the only reader of a condition's short forms, the compare, the paths,
  `toJson`, `fromJson`), `engine/` (the builders of the engine, what works a request out on a store, and the store in memory; below),
  `postgres/` (the store in PostgreSQL; below), `wire/` (the JSON form of the calls, its two ends, what a request is checked by, the domain as JSON).
  - `engine/`: `plan.ts` (`Planner`: what the domain says as a store's query, as who asks may see it; `tests.ts` its parts),
    `reference.ts` (`answerQuery`), `rows.ts` (the store's rows for one request), `reader.ts` (the records, their choices),
    `record-view.ts` (a record's fields as an object), `rights.ts` (what the access says of a user), `list-rights.ts` (what
    a user can do beside a list), `draft-row.ts` (a form's values as a row), `transaction.ts` (a change with its rules),
    `connect.ts`, `store-contract.ts`, `system.ts` (the entities the engine keeps for itself), `uploads.ts` (the files, a row each).
  - `postgres/`: in one piece, its types too (`api.ts`; its tests in `src/test/postgres/`): `statement.ts` (a store's query as one SQL statement), `keys.ts` (what texts and times compare by), `session.ts` (a
    transaction on a connection), `turns.ts` (a tenant's transactions in turn), `tables.ts` (the names and columns),
    `postgres-store.ts`, `upgrade-postgres.ts`.
  - `disk/`: in one piece, its types too (`api.ts`; its tests in `src/test/disk/`).
  - `s3/`: in one piece likewise (its tests in `src/test/s3/`); `signature.ts`: how a request and an address are signed.
  - `file-system/`: in one piece likewise (its tests in `src/test/file-system/`): `paths.ts`, `entries.ts` (a record as an entry).
  - `serving/`: what the file stores share: `file-headers.ts` (shown or a download); and for
    those whose place has no addresses `signed-addresses.ts`, `serve-file.ts` (the answer to a browser).
- Tests: Vitest in plain Node, also for the types. `npm test` in the folder.
  - With `DOMAIN_SPEC_POSTGRES` (the address of a PostgreSQL database, as its superuser) the store in PostgreSQL is tested too, and
    the board manager's tests and the file system's run on it; without it they run in memory and the others are skipped. Each file has a schema
    of its own, gone at its end; the role `domain_spec_test` stays. `pg` is a dev dependency, for these tests only.
    ```sh
    docker run -d -e POSTGRES_PASSWORD=test -p 127.0.0.1:55439:5432 postgres:17
    DOMAIN_SPEC_POSTGRES=postgres://postgres:test@127.0.0.1:55439/postgres npm test
    ```
  - With `DOMAIN_SPEC_S3` (the address of a storage with the interface of S3, its credentials `test` and `test-secret`) the files in S3
    are tested on it, too; without it only the signature and the requests. Its buckets stay: the storage is one for the tests.
    ```sh
    docker run -d -e AWS_ACCESS_KEY_ID=test -e AWS_SECRET_ACCESS_KEY=test-secret -p 127.0.0.1:55900:8333 chrislusf/seaweedfs server -s3
    DOMAIN_SPEC_S3=http://127.0.0.1:55900 npm test
    ```
  - `src/test/board-manager.ts` and `src/test/engine/board-manager-engine.ts` are the design's example, which `app-kit`'s tests
    use too.

## Open

- Field types: money with a currency per record, rich text.
- The app's definition as an interface for AI: its entities, queries and actions as an assistant's tools (a chat in
  the app, or an MCP server), with the engine's rights, and `when` and the fields' checks as for a user. Needs texts an AI
  understands and a backend that talks to a model.
- The backends (see `DESIGN.md`, "Who reads it"): a backend in PHP, XWiki. A store in
  Supabase is kept in the repository's `boxroom/domain-spec/supabase/` (its `about.md`), not used.
