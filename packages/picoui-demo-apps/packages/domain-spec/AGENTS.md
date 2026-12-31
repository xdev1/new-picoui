# domain-spec

`domain-spec`: the business of an app described in TypeScript: its entities, its actions and its rules, read by the views and by the
server alike, and a server in memory for demos and tests. No view and no look: `app-kit` makes the views of it.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- A workspace of the root, private (`"private": true`), never published under this name.
- `package.json`'s `exports` point to the source: it is read as it is, with no build.
- It imports nothing outside itself: no library, no picoui. It loads on a server, too. A test checks it
  (`src/test/boundary.test.ts`).
- All decisions, and the board manager written with them: `DESIGN.md`.

## The entries

- `domain-spec`: what an app describes its business with, and the types of the data.
- `domain-spec/server`: the server's part (the handlers, the rules, the access, `defineServer`, `inMemory`). No view imports it.
- `domain-spec/reading`: what a kit of views reads a domain with (`app-kit`). No app needs it.

## The code

- `src/main/`: `api/` (the public types, a file per topic), `dsl/` (the builders), `reading/` (the checks, the compare, the paths,
  `toJson`, `fromJson`), `server/` (the builders of the server, and the one in memory).
- Tests: Vitest in plain Node, also for the types. `npm test` in the folder. `src/test/board-manager.ts` and
  `src/test/server/board-manager-server.ts` are the design's example, which `app-kit`'s tests use too.

## Open

- Field types: money with a currency per record, rich text.
- The app's definition as an interface for AI: its entities, queries and actions as an assistant's tools (a chat in
  the app, or an MCP server), with the server's rights, and `when` and the fields' checks as for a user. Needs texts an AI
  understands and a backend that talks to a model.
- The XWiki adapter's package (`picoui-xwiki`: the adapter, the mapping of the entities to XWiki's pages and
  classes, an extension of its own with the endpoints) and where it lives; a proof of concept of server scripts in
  JavaScript (GraalJS) in XWiki.
