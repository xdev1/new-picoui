# pico-crud

`pico-crud` (a working name): data-driven business apps in React on picoui. The app describes each record type once and
gets its list, its page, its forms and its actions.

- picoui's conventions apply (`../picoui/CONVENTIONS.md`).
- A workspace of the root, private (`"private": true`). `package.json`'s `exports` point to the source: no build.
- React, Zod, TanStack Router and TanStack Query are the app's: peers all.

## The code

- `src/main/`: `api.ts` (the types), `core/` (without React: `resource()`, what a schema says of a field, the list's
  address, the changes of a record, the queries), `react/` (the table, the record's page, the fields, the forms, the
  routes), `texts/`.
- Its texts: the adapter's namespace `picoCrud`, the English master `texts/en.ts`, translations in `locales/`.
- The demo app: `src/demo/` (customers and orders over lists in memory), which picoui's explorer shows
  (`demo-apps.ts`, `#crud-demo`): `crudRoutes()` in an app frame of its own.

## Rules

- The frame is the app's (`crudRoutes()`). Tables are compact and striped. A list's page has its name as a header
  and is as high as its place: only its table's rows scroll.
- A form in a dialog has its labels beside the fields, right-aligned; a record's page has them above.
- A field's control comes from its Zod type: a string (also `z.email()`, `z.iso.date()`, `z.iso.datetime({ local:
  true })`), a number, a boolean, an enum, an array of an enum; each also optional, nullable or with a default. Any
  other type is an error. A field that may be left empty is `optional()` or `nullish()`.
- A field cannot be named `page`, `sort`, `dir` or `search`: the list's address has these names.
- Saving sends the changed fields only, an emptied one `null`. An unchanged record is not sent.
- After a change everything cached is stale and the tables load again.
- The names of referenced records asked for in one tick are one `getMany`.
- A list is shown from the cache for 30 seconds, unless something changed or the user reloads it.
- The page size is not in the address. A related tab's list is not either.
