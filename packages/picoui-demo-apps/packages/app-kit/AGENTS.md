# app-kit

`app-kit`: what an app in React on picoui needs beyond it: the forms, the tables and the paths of a business described with
`domain-spec`. The pages, the menu and the texts are the app's. Its first user is `../board-manager-next/`.

- picoui's conventions apply (`../../../picoui/CONVENTIONS.md`).
- A workspace of the root, private (`"private": true`), never published under this name.
- `package.json`'s `exports` point to the source: the apps read it as it is, with no build.
- What an app writes with it, and what was decided for it: `../../../domain-spec/DESIGN.md`, "In `app-kit`".

## The entry

- One entry, `app-kit` (`src/main/index.ts`): `DataRoot`, `EntityForm` with `FormTabs`, `EntityTable`, `ActionForm`, `UploadForm`,
  `ListCard`, `RouterRoot` with `PathLink`, and the hooks. It loads on a server, too: no element is made there.
- It exports nothing of `domain-spec` again: an app imports that from there.
- TanStack Query's core is its cache, React and picoui are the app's: peers all. No i18n library: picoui's `I18nAdapter`.

## The rules of its views

- Without a `DataRoot` around it a view throws. `RouterRoot` is optional: without one a form's tabs are in no path, and leaving a form
  asks nothing.
- After each change all that is shown is loaded again.
- A wrong column (a relation, a whole group, a file, a list) is a type error, and an error when it is rendered.

- A table's `savedFilters` are picoui's. `useSavedFilters(key)` keeps them in the browser, for this user alone; an app that shares them
  gives its own from its server. Not for records with an order of their own: their table has no filters.

## The router

- `router/hash-router.ts`: the app's path in the page's hash, after a prefix, in step with the browser's history, which it shares with
  other apps of the page. Its Back and Forward skip the entries of the others.
- A path is left only once nothing on it would be lost (a form with changes asks).

## The texts

- The kit's own: the English master `texts/en.ts`, the adapter's namespace `appKit`. The app's are its own: it gives each label.
- What is wrong with a value comes as a code of `domain-spec`, which `texts/texts.ts` gives a text; for a code of the app's own rules
  the adapter is asked, without a namespace.

## The code

- `src/main/`:
  - `react/`: the views; `api.ts` has their props. Nothing outside it imports React, a test checks it
    (`src/test/boundary.test.ts`).
  - `data/`: the cache. `form/`: a form's places, its values, the focus. `table/`: the columns, the filters, the records with an order.
    `value/`: what a value shows. `router/`, `texts/`, `shared/` (the icons, the styles).
- Its CSS (the block `app-kit`): `shared/kit-styles.ts`, a `<style>` that the `DataRoot` puts first into the document, so the app's CSS
  wins. An app gives its page's content the class `app-kit__page`: it scrolls, or its table does.
- Tests: Vitest in jsdom with picoui's setup, on the board manager of `domain-spec`'s tests; `*.server.test.ts` in plain Node.
  `npm test` in the folder.

## Open

- Signing in (picoui's login with the user's port, or the backend's own page as XWiki's).
- The board manager and the file center onto this package, in place of the apps' kit.
- The kit's translations (`locales/`), an adapter for i18next.
- Published or copied into projects, once its API has settled.
