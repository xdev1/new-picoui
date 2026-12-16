# Plan: component pages from Markdown

Temporary; to be deleted when done. Paths are relative to `packages/picoui/`.

## Goal

- One Markdown file per component: its text and small named examples, for both stacks next to each other.
- Each example runs on the page, with the same source shown below it as code.
- First the page header (the mechanics), then the tree view (data, events, state), then the rest.

## The format

`src/demo/page-header/page-header.md`:

````md
# Page header

The header of a page: its title, its badges, its subtitle and its actions.

## Badges

After the title, e.g. a status.

```html example
<ui-page-header heading="Supervisory Board">
  <span slot="badges">Active</span>
</ui-page-header>
```

```tsx example
import { PageHeader } from '@local/picoui/react';

<PageHeader heading="Supervisory Board" badges={<span>Active</span>} />
```
````

- `example` after the language: the block runs. Without it, it is only shown.
- An `html` and a `tsx` block under one heading belong together; the page shows the one of the chosen stack.
- A `tsx` block: imports, then either one JSX expression (the script wraps it in a component) or, with state, a
  `function Example()`.
- A `ts` block: the script of the `html` block before it, e.g. `tree.nodes = …`.

## How it works

Like `npm run elements`: a script generates, the demo imports.

```
page-header.md ──scripts/examples.ts (Node, marked)──> .generated/examples/ ──> demo, tsc
```

- `scripts/examples.ts` (`npm run examples`) writes per page:
  - the text as finished HTML, and the examples' sources
  - each `tsx` block as a file of its own, which the demo runs and `tsc` checks
- A small Vite plugin runs it again when a `.md` file changes (`npm run dev`).
- One element for all these pages (`ExamplePage`) shows the text, the running examples and their code. Each
  `##` part is a view: the page's navigation lists them and shows one at a time.
- `marked` is a dev dependency and runs only in Node: none of it reaches the browser.

## Step 1: the page header (done)

1. Add `marked` (`devDependencies`).
2. `scripts/examples.ts` with its test (`src/test/scripts/examples.test.ts`): blocks found and paired, JSX wrapped, an
   error for an example without its other stack.
3. `npm run examples` before `dev`, `typecheck` and `test:browser`, beside `npm run elements`; the Vite plugin.
4. `ExamplePage` and its CSS (the frame, the code block).
5. `page-header.md`: title only, subtitle, badges, actions, narrow (the actions wrap).
6. `ui-demo.ts` uses it; `page-header-demo.ts`, `page-header-react-demo.tsx` and their CSS go.
7. A browser test: each example runs in both stacks, its code is shown, the navigation lists the headings.
8. `AGENTS.md`: the format, the script, the page.
9. `npm run format`, `typecheck`, `test`, `test:browser`, and a look at the page in the browser.

## Step 2: the tree view (done)

- `ts example` blocks; React with state (`selected`, `expanded`).
- Examples: basic, icons, disabled, expand and collapse all, events.
- Afterwards decide: does the format hold for the other pages?

## Step 3: the dialogs (done)

- Functions without an element; examples of one stack only (`only`); DOM nodes by a `<template>`.

## Step 4: the toasts (done)

- The settings (`configure`) as examples of their own, no settings form.

## Later

- The other component pages, one at a time. Bigger playgrounds stay `.ts` and `.tsx`. The two apps stay as they are.
- The API side: object types with their fields (`TreeViewNode`), functions (dialogs, toasts), React defaults,
  `::part(…)`, backticks as code.
- Small repairs, independent of this: `</app-root>` in 8 demos (should be `</ui-app-root>`), the unused
  `typedoc.json`, `custom-elements-manifest.config.mjs` and `customElements` in `package.json`.

## To check early

- `@local/picoui/react` in an example must resolve to `src/main`, not to `dist/`: else the page has every element
  twice. `tsconfig.json` does so (`customConditions: ["source"]`), `vite.config.ts` has no such setting yet.
- Whether dprint formats the code blocks inside Markdown, and accepts a bare JSX expression there.

## Choices made here (say so if you want them differently)

- The code opens below an example by a button, closed at first; a long one scrolls.
- No syntax highlighting and no copy button at first: each would be a topic (or a dependency) of its own.
