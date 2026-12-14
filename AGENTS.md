# picoui

pico:ui (`picoui` in every technical name): UI elements for any stack, as custom elements with React wrappers. One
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

## TODO

Open; nothing of it is decided.

- The package's `AGENTS.md` files still name the packages the elements were forked from (`@local/cockpit`,
  `@local/dialogs`, `@local/toasts`, `@local/upload-manager`, `@local/data-table`, `@local/archive`, `@local/vdom`)
  and, in a few places, a root page with other demos: to be reworded for this repository.
- The package's `description`.
- The documentation site: the package's pages are in `packages/picoui/docs/`, the site that builds them is not here.
- The upload manager: to move out of the package (an application feature, see "Later" in the package's `AGENTS.md`).
- The React components of the status view, the login, the nav tree, the top bar and the cockpit.
- The pinned `jsdom`: a test setup that works with the current one.
- Whether a React `AppRoot` without a `theme` takes the theme of a provider element (`<ui-app-root>`) around its
  React root: it does not (its components answer from React's context), so the demo hands its React roots the theme
  itself. An app normally has only one app root.
