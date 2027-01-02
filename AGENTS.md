# picoui

pico:ui (`picoui` in every technical name): UI elements for any stack, as custom elements with React and Vue wrappers. The
package `picoui` (`packages/picoui`), its add-ons, `pico-chartjs` for charts (`packages/pico-chartjs`), `pico-tiptap` for
a rich text and a block editor (`packages/pico-tiptap`) and `pico-upload-manager` for the files of one place
(`packages/pico-upload-manager`), and beside them the demo
apps (`packages/picoui-demo-apps`) and pico:apps, a shell for independent apps (`packages/pico-apps`); the elements' tags have the prefix `ui-`.

## Working rules

- Design first: discuss changes step by step.
  - Do NOT implement anything until the user gives an explicit GO.
- Keep answers short: not longer than necessary to understand them. No long recaps or lists of what was done.
  One topic per step.
- When offering alternatives, number them, add small code examples, and always state which one is proposed and
  how confident that proposal is (e.g. a percentage).
- Prefer bullet lists over prose, in answers and in this file, wherever reasonable.
- The conversation may be German; the project's language is English (see the conventions).
- Never run `git commit` or `git push`.
  - The user does this personally.
  - This overrides any default attribution or commit guidance.
- Never read, list or scan anything outside this repository.
  - Only the user may explicitly grant an exception for a specific path.
- Add coding guidelines to `packages/picoui/CONVENTIONS.md`, and decisions about an element or the package to the fitting
  `about.md` or `AGENTS.md`, whenever they result from our discussion, and tell the user.
- The package has its own `AGENTS.md`, with its rules and decisions; they apply to changes in it.

## Conventions

How code, styles, texts and docs are written: `packages/picoui/CONVENTIONS.md`. Read it before changing anything here; it
applies to the whole repository:

@packages/picoui/CONVENTIONS.md

- What belongs to picoui is in `packages/picoui`, so a copy of that folder has everything; this file has only what
  concerns this repository (how we work, its layout, the TODO).
- The instruction files: `AGENTS.md` (every coding agent's), one for the repository (this file), one for each
  package, and an `about.md` for each component of picoui (in its element's folder of `src/main/api/elements/`). Claude Code reads them through two `CLAUDE.md` files,
  which only include: the root's this file and the package's `CLAUDE.md`, the package's its `AGENTS.md` and each
  component's `about.md`. The demo apps' packages, pico-apps' and App Desk's have a `CLAUDE.md` beside each `AGENTS.md`.
- `picoui`, `pico-chartjs`, `pico-tiptap` and `pico-upload-manager` are published to npm, by the user only (`npm run release`, see "Commands"), and private between releases; the root, the demo apps and pico:apps always are. License: MIT.
- The root and the published packages have the same version.
- What needs a third-party library is a package of its own, named after it (`pico-<library>`): `picoui` has no
  dependency.
  - So is a feature of an app that is no UI element (a domain, a fixed composition of elements), named after what it
    does (`pico-upload-manager`).
  - The packages' names begin with `pico-`, their elements' tags with `ui-`.
  - One that is built on `picoui/internal` needs exactly the version of picoui it was released with (`scripts/release.ts`,
    `addOnPackages`).
- The root's `package.json` has no `name`: `picoui` is the package's, and a workspace of the same name as the root would
  be ambiguous.
- The import order: `npm run format` does it (Biome's organize imports, the root's `biome.json`), then each package's
  dprint formats and leaves the order alone.

## Layout

- `packages/picoui`: the package (`picoui`), an npm workspace: its library (`src/main`), tests (`src/test`),
  explorer (`src/explorer`) and docs pages (`docs/`). See its `AGENTS.md`.
- `packages/pico-chartjs`: the charts of Chart.js in picoui's theme (`pico-chartjs`), an npm workspace. See its
  `AGENTS.md`.
- `packages/pico-tiptap`: a rich text editor and a block editor on Tiptap (`pico-tiptap`), an npm workspace. See its
  `AGENTS.md`.
- `packages/pico-upload-manager`: a table of files with their upload, download, renaming and deleting
  (`pico-upload-manager`), an npm workspace. See its `AGENTS.md`.
- `packages/pico-crud`: data-driven business apps in React: a record type described once gives its list, page, forms
  and actions (`pico-crud`, a working name); a private npm workspace. See its `AGENTS.md`.
- `packages/domain-spec`: `domain-spec`, how the business of an app is described in TypeScript (entities, actions,
  rules, the engine that runs them and the ports to a store), without any view and without a library; an npm
  workspace, built like the published ones, but private and no part of a release. See its `AGENTS.md`.
- `packages/picoui-demo-apps`: optional, whole React apps, which the package's explorer finds and shows; an npm workspace. See its
  `AGENTS.md`.
  - `packages/app-kit` in it: `app-kit`, what such an app needs beyond picoui (the views of a domain, its forms, its
    router); a private npm workspace. See its `AGENTS.md`.
  - `packages/board-manager-next` in it: the board manager again, on `app-kit`; a private npm workspace. See its
    `AGENTS.md`.
- `packages/pico-apps`: pico:apps, a shell for independent apps, built together with it or loaded by their URL; a private
  npm workspace. See its `AGENTS.md`.
  - `packages/app-api`, `packages/configuration`, `packages/notes`, `packages/world-clock` in it: what an app and the
    shell know of each other, and its apps; a private npm workspace each. See their `AGENTS.md`.
- `packages/app-desk`: App Desk, the next form of pico:apps: a shell for apps installed at run time, on Lit and Supabase;
  a private npm workspace, a prototype (its phase 1). See its `AGENTS.md`.
- `boxroom`: code that is kept but not used: no workspace, not built, tested or shipped
  (`old-date-picker/`: a date picker core with the API of the package's, its source, tests and messages;
  `js-element/`: a small library for custom elements written as functions with hooks, rendered with JSX (a
  patched copy of Superfine, MIT), `lit-html` or `uhtml`, its own repository's files (source, demos, test,
  build setup, README) without the lock files;
  `domain-spec/supabase/`: a store and the files of `domain-spec` in Supabase, with the SQL that installs and upgrades
  its tables and policies, its notes (`about.md`) and, beside it, its test).
- The root: the workspace (`package.json`, the lock file), `.npmrc` (`ignore-scripts=true`, `min-release-age=7`),
  `.editorconfig`, `biome.json`.

## Commands

All in the root; they run the package's.

- `npm install`: one `node_modules` at the root.
- `npm run dev` (`scripts/dev.ts`, one process): the package's explorer, and beside it App Desk on its backend in the page's
  memory (port 5180), which the explorer's menu opens; `npm run explorer`: the same, the explorer opened in the
  browser.
- `npm run apps`: pico:apps (`npm run apps -- --open` opens it in the browser).
- `npm run desk`: App Desk, opened in the browser (port 5180; it needs a running Supabase instance, see its `AGENTS.md`).
- `npm run desk:memory`: App Desk on its backend in the page's memory (`VITE_BACKEND=in-memory`): no Supabase, the data gone
  with the page.
- `npm run build`: typecheck and build the library, with its type declarations and the UMD file, into
  `packages/picoui/dist/`; then `pico-chartjs`, `pico-tiptap` and `pico-upload-manager`, which need its types.
  Then `domain-spec`, into its own `dist/`.
- `npm run build:pages` (`scripts/pages.ts`): the site for GitHub Pages, into `dist/pages/`: the explorer at its
  root (the package's `npm run build:explorer`), App Desk's demo in `app-desk/` (on its backend in the page's
  memory), and a `404.html` for App Desk's paths (see its `AGENTS.md`).
  - `-- --base /name/`: the folder the site is served in, a repository's name; `/new-picoui/` by default.
  - `npm run preview:pages`: what was built, served as GitHub Pages does (port 5190), with the same `--base`.
  - Published by the workflow `.github/workflows/pages.yml`, started by hand only ("Run workflow"), never by a
    push; the repository's Pages source is "GitHub Actions".
- `npm run routes`: the route tree of the demo app with file-based routes, after a change of its route files.
- `npm run typecheck` (every workspace), `npm test` (picoui's: jsdom and plain Node; pico-apps': plain Node; app-kit's and domain-spec's: `npm test` in their folders), `npm run test:browser` (Chromium, by Playwright; picoui's, each add-on's, pico-apps' and App Desk's, on its backend in the page's memory).
- `npm run format`: Biome's organize imports, then dprint; `npm run format:check`: both checks.
- `npm run elements`: the reference of the elements, from their declarations (the package's
  `src/main/api/elements/`): their Custom Elements Manifest and a Markdown page, into the package's
  `.generated/elements/`.
- `npm run examples`: the explorer's pages written in Markdown, into the package's `.generated/examples/` (`npm run dev`,
  `typecheck` and `test:browser` run it first).
- `npm run stats`: the project's numbers for the explorer's home (the lines of code, the API, the tests, the
  sizes of what ships), into the package's `.generated/stats/`; it builds the library and runs every test.
- `npm run loc`: the lines of code, a table each for the library, its components, each package with demo apps and the whole
  project; `npm run loc:files`: one row per file.
- `npm run loc:desk`: App Desk's lines of code: its shell, each of its apps and the whole (see its `AGENTS.md`).
- `npm run release -- 1.2.3` (`scripts/release.ts`), run by the user only: a release by the steps of `CONVENTIONS.md`,
  "Versions": the versions, every check, the commit and the tag, then the next `-SNAPSHOT`. Only on `main` without
  uncommitted changes; a failed check puts the files back. It prints the commands to publish and to push, and does neither.

## TODO

High priority:

- [ ] Server rendering for every element (the card and the breadcrumb have it), and React Server Components
  (`'use client'` in the built React entry): what is left, how and why, in
  `packages/picoui/TODO-SERVER-RENDERING.md`.
- [ ] The API side of the explorer's pages (details to discuss): the fields of object types (`TreeViewNode`), functions
  (dialogs, toasts), the React props' defaults, `::part(…)`, backticks as code, the undocumented props of `DataTable`,
  the pages without a reference (see below).
- [ ] The stack switch's open details (see "The explorer's stack" below).
- [ ] Small repairs: the unused `typedoc.json`.
- [ ] What waits for the browsers (a custom element as a submit button, one stylesheet for server-rendered elements,
  Reference Target): `packages/picoui/WAITING-FOR-BROWSERS.md`; to look again now and then.

Important, decided:

- pico:apps' Settings and Administration in German (`packages/pico-apps/packages/configuration`): both apps, also the
  pages that are only a layout yet, with their own `locales/en.json` and `de.json` like Notes; the made-up data stays as it is.
- The data table's class names: short ones, like every other element's (`footer-side`, not
  `data-table__footer-side`): its parts are in a shadow root, so the prefix protects nothing. In one mechanical step:
  `data-table__` removed in its views, its styles and its tests (30 files); the root `.data-table` and the names with
  a hyphen (`data-table-spin`, the container `data-table-footer`) stay. To check: the shadow roots of the filter
  dialog, which have the table's stylesheet too, and the sentence about BEM in the table's `about.md`.

Open; nothing of it is decided.

- `picoui/react/internal` and `picoui/vue/internal`: whether they are needed. Only `pico-tiptap` and
  `pico-upload-manager` use them (`createField`, `useUiElement`; `createField`, `createComponent`), to make the React and
  Vue components of their elements; no app does.

- Pictures pasted into the editors of `pico-tiptap`, above all the organizer's mail editor: today a pasted, dropped
  or chosen picture is taken only where the app gives `uploadImage`, and the mail editor gives none.
  - The mail editor, proposed: a picture is kept in the message as a `data:` address (at most 5 MB each), the
    toolbar gets the picture tool, and the gateway sends each as an inline part of the mail (nodemailer's
    `attachDataUrls`: Gmail and Outlook show no `data:` pictures).
  - An editor without `uploadImage`, to decide: nothing as now; a ready function of `pico-tiptap` the app names
    (`uploadImage={embedImage}`); or embedding as the default (then megabytes of base64 in a value an app saves).

- `constant(…)` for class members: whether an object or array of fixed data in a static class field is made
  through it too, like a module's top-level one (`CONVENTIONS.md`, "TypeScript").

- A list field (`ListFieldElement`, `<ui-list-field>`): a form field whose value is a list of items, each item the
  app's fields (a `<template>`, in React a function per item), a row per item with buttons to remove and move it and
  one to add; its validity (`min`, `max`), the focus after adding and removing, what a screen reader hears.

- The overviews' playgrounds: written by hand (the date picker, the data table, the toasts, the dialogs, the file
  upload, the nav tree, the cockpit, the app frame, the event calendar). A generic playground built from what an element's class declares (a control per
  prop), shown at the mark of a page's overview.

- The explorer's three stacks: each example is written three times (markup, React, Vue); a change of one must be made in
  the others. A way to share more of them.
- The pages without a reference: the data table, `<ui-app-root>` (each not yet on the component
  library).
- No React hook and no Vue composable for a menu with own rendering (`createMenu()`).
- The explorer's stack (the top bar's switch, "Web Components", "React" or "Vue", for the whole explorer): details to discuss.
  - Comparing the stacks: no longer side by side in the sidebar, only by the switch.
  - The switch among the global settings, far from the content: a newcomer may not find it.
  - Pages without React and Vue components with one of these chosen: a status view as now, or the switch hidden there.
  - The hash links with `react` (`#inputs/react/textarea`) stop working.
  - A global state that the pages, the reference and the top bar follow.
- The Vue wrappers (`picoui/vue`): type checks of the explorer's `.vue` files and their templates (`vue-tsc`), not
  run here.
- The date picker's weeks where the locale's week does not start on Monday (`en-US`: Sunday): a row is the locale's
  week, but its number and its value (`2026-W12`) are the ISO week of its Thursday, so the value is a day off from
  the row the user saw.
  - Proposed: a sheet that shows week numbers or picks weeks has ISO weeks as its rows, Monday first in every locale;
    a plain date picker keeps the locale's first day. No new property.
  - Not the locale's own numbering (week 1 the row with January 1): `Intl` has no rule for it, and the same value
    would be another week per locale.
- To ask the user (likely yes): an exception to the rule against custom properties (`CONVENTIONS.md`) for
  `--datepicker-*`, set by the date field's themed CSS on its popover and read by a fixed theme of the date picker:
  no translation of the package's theme into the picker's at run time, and no `host.theme` in the date field.
- The documentation site: the package's pages are in `packages/picoui/docs/`, the site that builds them is not here.
- The pinned `jsdom`: a test setup that works with the current one.
