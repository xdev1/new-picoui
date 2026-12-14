# Design language

A small, general-purpose design language: `design-language.css` (plain CSS, no dependencies). It styles the demo
pages of components (the page around the component under test, never the component itself).

- The master is the folder `design-language/` next to this file: `design-language.css`, and `demo.html`, every class
  and token on one page, opened straight from the file system (its tabs switched by a few lines of its own).
- A demo keeps its own `ui.css` (e.g. `src/demo/ui/ui.css`) with only the parts of the master it really uses: the
  tokens it needs, and only the blocks (`ui-button`, `ui-tabs`, …) its page has. Nothing is imported from a shared
  package, so each package stays copyable on its own.
- The tabs' behavior (ids, ARIA, keys, the URL hash) is no part of it: a demo with tabs has its own script for them
  (e.g. `src/demo/ui.ts`).
- A change is made in the master; a demo's `ui.css` takes it when that demo needs it. An improvement made in a demo
  comes back to the master.
- The rules for changing it (principles, usage, tokens) are in the header of `design-language.css`; read it before
  changing anything.
- Its `--ui-*` tokens are the default look of the components: a component's default theme follows them, and a change
  of a token is made in those defaults too.
- Where it is reasonable, the themes of the universal packages take their look (colors, fonts and text sizes, radii,
  shadows) from the tokens: a default is a token's value or derived from tokens (e.g. a `color-mix()` of the
  accent). A value that several packages need is a candidate for a new token; the tokens stay few.
- The `--ui-*` tokens are allowed only in demos, never in a package's library code (not even read with a fallback).
