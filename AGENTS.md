# picoui

pico:ui (`picoui` in every technical name): UI elements for any stack, as custom elements with React and Vue wrappers. One
package, `@local/picoui` (`packages/picoui`); the elements' tags have the prefix `ui-`.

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
- Add coding guidelines to the fitting `AGENTS.md` (or to `packages/ai/instructions/`, when they are project
  independent) whenever they result from our discussion, and tell the user.
- The package has its own `AGENTS.md`, with its rules and decisions; they apply to changes in it.

## Conventions

The general rules for code, CSS and texts: `packages/ai/instructions/` (see its `README.md`), project independent and
AI-agnostic: plain Markdown, no imports, no names of this repository.

- The instruction files: `AGENTS.md` (every coding agent's), beside it a `CLAUDE.md` with only `@AGENTS.md` (Claude
  Code); the root and the package have the pair.
- `packages/ai` is no workspace (no `package.json`).

Read these general rules before changing anything here; they apply to the whole repository:

@packages/ai/instructions/common/general.md
@packages/ai/instructions/common/typescript.md
@packages/ai/instructions/common/versioning.md
@packages/ai/instructions/frontend/general.md
@packages/ai/instructions/frontend/css.md
@packages/ai/instructions/frontend/i18n.md
@packages/ai/instructions/frontend/react.md
@packages/ai/instructions/frontend/custom-elements.md

The rules of this repository on top of them:

- The package is private (`"private": true`, `@local/picoui`), not published to npm. License: MIT.
- Names: `picoui` is only the name of the project and the package; no type, function, tag or i18n namespace has it.
  The tags' prefix is `ui-` (`<ui-text-field>`), the provider of the theme and the texts is the app root
  (`AppRootElement`, `<ui-app-root>`; React's `AppRoot`), the theme `UiTheme` (`createUiTheme()`), the i18n namespace
  `'ui'`.
- The import order (`common/typescript.md`): `npm run format` does it (Biome's organize imports, the root's
  `biome.json`), then the package's dprint formats and leaves the order alone.

- Pinned test tools (`packages/picoui/package.json`):
  - `jsdom` `30.1.0`: a later one does not focus an element with a `popover` attribute (it has no Popover API to
    show it), so the menus' tests fail.
  - `typescript` `7.1.1-rc`: the first version with the compiler's API (`typescript/sync`), which the elements'
    reference reads the props' types with; the release candidate until 7.1 is released.
  - `playwright` `1.63.0`: the version whose Chromium is installed; a newer one needs `npx playwright install`.

## Layout

- `packages/picoui`: the package (`@local/picoui`), an npm workspace: its library (`src/main`), tests (`src/test`),
  demo (`src/demo`) and docs pages (`docs/`). See its `AGENTS.md`.
- `packages/ai`: no component: the AI-agnostic instructions (see "Conventions").
- The root: the workspace (`package.json`, the lock file), `.npmrc` (`ignore-scripts=true`, `min-release-age=7`),
  `.editorconfig`, `biome.json`.

## Commands

All in the root; they run the package's.

- `npm install`: one `node_modules` at the root.
- `npm run dev`: the package's demo (`npm run dev -- --open` opens it in the browser).
- `npm run build`: typecheck and build the library into `packages/picoui/dist/`.
- `npm run typecheck`, `npm test` (jsdom and plain Node), `npm run test:browser` (Chromium, by Playwright).
- `npm run format`: Biome's organize imports, then dprint; `npm run format:check`: both checks.
- `npm run elements`: the reference of the elements built on the component library, from what their classes declare:
  their Custom Elements Manifest and a Markdown page, into the package's `.generated/elements/`.
- `npm run examples`: the demo's pages written in Markdown, into the package's `.generated/examples/` (`npm run dev`,
  `typecheck` and `test:browser` run it first).
- `npm run loc`: the lines of code, a table each for the library, its components, each of the demo's apps and the whole
  project; `npm run loc:files`: one row per file.

## TODO

High priority:

- [ ] The API side of the demo's pages (details to discuss): the fields of object types (`TreeViewNode`), functions
  (dialogs, toasts), the React props' defaults, `::part(…)`, backticks as code, the undocumented props of `DataTable`,
  the pages without a reference (see below).
- [ ] The stack switch's open details (see "The demo's stack" below).
- [ ] A bug of the React wrappers (`react/use-ui-element.ts`): the app's `ref` is still `null` in its first effects,
  since the wrapper gives the element after a second render. `useEffect(() => ref.current!.focus(), [])` throws.
- [ ] Small repairs: the unused `typedoc.json`, `custom-elements-manifest.config.mjs` and `customElements` in
  `package.json`.

Important, decided:

- The constants' names (`common/typescript.md`, "Constants"): new files follow the rule; the existing code does not
  yet. To rename, in one mechanical step: every object and array constant at the top level of a module, every source
  text there (CSS, SVG, markup: `SCREEN_CSS`, `CLEAR_ICON`) and every static field, from CONSTANT_CASE to camelCase
  (`OBSERVED_ATTRIBUTES`, `DEFAULT_THEME`, the texts' `EN`), also in
  the examples of the instruction files (`frontend/i18n.md`) and in the `AGENTS.md` files that name them.

Open; nothing of it is decided.

- The demo's three stacks: each example is written three times (markup, React, Vue); a change of one must be made in
  the others. A way to share more of them.
- The pages without a reference: the data table, the upload manager, the file upload, `<ui-app-root>` (each not yet
  on the component library).
- No React and no Vue component for: the date picker, the upload manager, a menu button without its chevron, a menu's sheets, a
  menu's own theme and own rendering.
- The demo's stack (the top bar's switch, "Web Components", "React" or "Vue", for the whole demo): details to discuss.
  - Comparing the stacks: no longer side by side in the sidebar, only by the switch.
  - The switch among the global settings, far from the content: a newcomer may not find it.
  - Pages without React and Vue components with one of these chosen: a status view as now, or the switch hidden there.
  - The hash links with `react` (`#inputs/react/textarea`) stop working.
  - A global state that the pages, the reference and the top bar follow.
- The Vue wrappers (`@local/picoui/vue`): type checks of the demo's `.vue` files and their templates (`vue-tsc`), not
  run here.
- Angular wrappers (typed components and directives), a package of their own: they need Angular's compiler and package
  format, which the demo's Angular guide (the elements used directly) does not.
  - For them: completion and type checks in templates (`$event` too, no `CUSTOM_ELEMENTS_SCHEMA`), `[(value)]`, Angular's
    forms without an adapter of the app's, `<ng-template>` as content (the data table's cells, the dialogs).
  - To try first: whether Angular's compiler works beside this repository's TypeScript version.
  - `injectDialogs()` (the dialogs with a text, an `<ng-template>` or a component as content, destroyed with the
    dialog): a plain function, so it needs no compiler and can be an entry of this package
    (`@local/picoui/angular`), also without the wrappers. Proposed.
- To ask the user (likely yes): an exception to the rule against custom properties (`frontend/css.md`) for
  `--datepicker-*`, set by the date field's themed CSS on its popover and read by a fixed theme of the date picker:
  no translation of the package's theme into the picker's at run time, and no `host.theme` in the date field.
- The package's `AGENTS.md` files still name the packages the elements were forked from (`@local/cockpit`,
  `@local/dialogs`, `@local/toasts`, `@local/upload-manager`, `@local/data-table`, `@local/archive`, `@local/vdom`)
  and, in a few places, a root page with other demos: to be reworded for this repository.
- The package's `description`.
- The documentation site: the package's pages are in `packages/picoui/docs/`, the site that builds them is not here.
- The upload manager: to move out of the package (an application feature, see "Later" in the package's `AGENTS.md`).
- The pinned `jsdom`: a test setup that works with the current one.
