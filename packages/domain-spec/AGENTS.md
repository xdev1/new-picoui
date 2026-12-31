# domain-spec

`domain-spec`: the business of an app described in TypeScript: its entities, its actions and its rules, read by the views and by the
engine alike, and a backend in memory for demos and tests. No view and no look: `app-kit` makes the views of it.

- picoui's conventions apply (`../picoui/CONVENTIONS.md`).
- A workspace of the root, a package beside picoui's, built like them, with the root's version. Private (`"private": true`) and
  no part of a release (`scripts/release.ts`): never published under this name.
- Each entry in `exports` has three targets, in this order: `source` (this repository's packages, which set the condition),
  `types`, `default`. `npm run build` (the root's too) builds an entry each into `dist/`, and their type declarations into
  `dist/types/` (`tsconfig.types.json`); a backend's library stays outside. npm would ship `dist/` only.
- It imports nothing outside itself: no library, no picoui. It loads on a server, too. A test checks it
  (`src/test/boundary.test.ts`).
  - Except a backend's entry (`domain-spec/supabase`), which imports its one library, an optional peer dependency. No other
    entry imports a backend's.
- All decisions, and the board manager written with them: `DESIGN.md`.

## The entries

- `domain-spec`: what an app describes its business with, and the types of the data.
- `domain-spec/engine`: the engine's part (the handlers, the rules, the access, `defineEngine`), what runs it on a store (`connect`,
  the ports `Store` and `FileStore`, `storeContract`), the store in memory (`inMemory`), and what changes for a backend from an
  installed domain to the one of now (`changesOf`, with the steps `rename` and `drop`). No view imports it.
- `domain-spec/reading`: what a kit of views reads a domain with (`app-kit`). No app needs it.
- `domain-spec/wire`: the data provider's calls as JSON, between the views and a backend (`remoteData`, `answer`), and a domain
  as JSON (`domainToJson`). It imports nothing of the engine.
- `domain-spec/supabase`: a store and the files in Supabase (`supabaseStore`, `supabaseFiles`), and the SQL that installs and
  upgrades their tables and the engine's rights as policies (`supabaseUpgrade`). Only an app on Supabase imports it.

## The code

- `src/main/`: `api/` (the public types, a file per topic), `dsl/` (the builders), `reading/` (the checks, the compare, the paths,
  `toJson`, `fromJson`), `engine/` (the builders of the engine, what works a request out on a store, and the store in memory),
  `wire/` (the JSON form of the calls, its two ends, the domain as JSON), `supabase/` (`tables.ts`: an entity as a table, a row
  as its record; `schema.ts`: the SQL; `policies.ts`: the rights as SQL; `constraints.ts`: what a table refuses itself; `upgrade.ts`: both, and what changed, as one upgrade;
  `store.ts`, `files.ts`).
- Tests: Vitest in plain Node, also for the types. `npm test` in the folder. `src/test/board-manager.ts` and
  `src/test/engine/board-manager-engine.ts` are the design's example, which `app-kit`'s tests use too.
  - `src/test/supabase.test.ts` runs against an instance the environment names, else only its SQL is checked:
    `DSPEC_SUPABASE_URL`, `DSPEC_SUPABASE_KEY` (its public key), `DSPEC_SUPABASE_EMAIL` and `DSPEC_SUPABASE_PASSWORD` (a user
    to log in as), `DSPEC_SUPABASE_PSQL` (a command that runs SQL from its input as the database's owner, e.g.
    `docker exec -i supabase_db_pico-apps psql -U postgres -v ON_ERROR_STOP=1 -q`). Its tables and its bucket start with
    `dspectest_`, and are gone after it.

## Open

- Field types: money with a currency per record, rich text.
- The app's definition as an interface for AI: its entities, queries and actions as an assistant's tools (a chat in
  the app, or an MCP server), with the engine's rights, and `when` and the fields' checks as for a user. Needs texts an AI
  understands and a backend that talks to a model.
- The backends (see `DESIGN.md`, "Who reads it"). Supabase is the first (see "A store in Supabase" there); after it a Node
  server with PostgreSQL, a backend in PHP, XWiki.
- Installing and upgrading the other backends, on the engine's `changesOf()`, as Supabase's does (see `DESIGN.md`, "A store in
  Supabase").
- XWiki as a backend, with only the browser and XWiki: the engine in TypeScript runs in the browser, its store and its
  files are XWiki's REST API under the user's own login. Not designed, and nothing of XWiki is checked yet. Thought of so far:
  - An entity is an XClass in a space of its own, a record a page with one XObject, a stored query one in XWiki's
    query language, a file an attachment of the record's page.
  - The rights of the domain are written into XWiki, which enforces them: one per entity on its space, one per record as
    a rights object on its page, with each save; restricted fields in a second XObject on a page with rights of its own.
    A right per action, or by a condition XWiki cannot say, has no counterpart: there the views only guide.
  - The rules run in the browser only: a record saved past the app skips them.
  - To check first: who may write a page's rights objects; a change of several pages is not all or nothing.
  - The other way, a server's scripts in JavaScript (GraalJS) inside XWiki, answering the calls as JSON: a proof of
    concept; and the adapter's package (`picoui-xwiki`) and where it lives.
