# picoui: conventions

How code, styles, texts and docs are written in picoui. To be read before any change. What picoui is and what was decided
for each element: `AGENTS.md`.

## General

- English everywhere: code, comments, docs. Except translated texts (`locales/`, the explorer's German, test data).
- For any stack: no UI library and no i18n library in `src/main`. React only in the `react/` folders, Vue only in `vue/`,
  Lit only in `lit/`.
- `src/` has three trees:
  - `main/`: the library, what ships (the entries and what they import).
  - `test/`: the tests, in the folders of what they test (`test/ui/text-field.test.ts` tests `main/ui/text-field.ts`), with
    the shared setup (`test/setup.ts`).
  - `explorer/`: the explorer, "pico:ui Explorer" (`npm run dev`).
  - Tooling stays outside (`scripts/`, the configs).
- File names in kebab-case, every kind of file: `text-field-element.ts` (it exports `TextFieldElement`).
- Decisions (also small ones) go into `AGENTS.md` (a component's into its `about.md`), in the same step as the code: the decision, not the rejected
  alternatives.
- No history, in code or docs: they say what is and why, never how it came to be (no dates, no "… before", "renamed
  from"). Git has the history. A reason stays where it is not obvious.
- Ask before adding a dependency. The library has no runtime dependency.
- Every change of the public API comes with a test and a usage example in the explorer.
- What a tool writes for developers goes into `.generated/` (coverage, screenshots of failed browser tests, generated
  source): gitignored, skipped by the formatters. Not `dist/`: the product, which `exports` points to.

## Browsers and bundlers

- Only the latest Chrome, Edge, Firefox and Safari. `build.target: 'es2024'` and `build.cssTarget: 'esnext'`: the CSS
  stays as it is (else the minifier lowers modern CSS like `light-dark()` wrongly), the JavaScript lowers newer syntax that
  not every one of them has yet (`using`).
- The library uses nothing only a bundler has (e.g. Vite's `import.meta.env`): its source works and type-checks in every app.
  - A warning about a wrong use (`console.warn`) has no condition "only in development": it appears only where something is
    wrong, and a check at build time would remove it for everyone who installs the built package.

## TypeScript

- Strict mode. No `any`: use `unknown` and narrow it. No `@ts-ignore`; `@ts-expect-error` only with a reason.
- The API types: in `src/main/api/`, types only, which import nothing outside it (but the English texts, whose keys
  are the texts' types; `src/test/api/boundary.server.test.ts`). A class of the API is a `declare class` there, which the
  real class implements (`FormDialogData`). An element's own types are in its declaration
  (`api/elements/button/button-element.ts`: `ButtonVariant`), also those other elements use (the menu button imports
  `ButtonVariant` from there); the types of no single element in a file per topic in `api/common/` (`theme.ts`, `menu.ts`,
  `layout.ts`, …), and the data table's, which has no declaration, in `api/elements/data-table/`. The React and the Vue wrappers and the entry for Lit keep their own in their folders (`react/api/`, `vue/api/`, `lit/api/`), so each can be removed
  in one piece.
  - Their comments, and those of the functions the entries export, are TSDoc (`/** … */`): the editor shows them, and the
    reference is generated from them.
  - The entries export them flat: a topic's file in one line (`export type * from './api/common/theme.js'`), a declaration's
    types by name (`export type { ButtonSize, ButtonType, ButtonVariant } from './api/elements/button-element.js'`: the
    whole file would export its declared class too, which clashes with the element's class). A test checks that every
    entry has them all (`src/test/api/entry-types.server.test.ts`). No namespaces, neither of types nor of values.
- Type names: at least two words where reasonable, with the feature as the prefix of a generic word (`TableColumn`,
  `NavTreeItem`, `ToastPlacement`), so they do not collide with an app's. Never the name of a global type (`Element`, `Node`,
  `Event`, `File`, `Selection`, …). Unique within an entry.
  - The exception: the package's theme, `Theme` (`createTheme()`), the one theme of every element, named like a UI
    library's own; an app with a `Theme` of its own imports it under another name.
- `.tsx` only for a file with JSX, else `.ts`.
- A comment line is at most 100 characters wide, with its indentation and its marker (`*`, `// `); code is at
  most 120. No formatter wraps comments: a test checks those of the API (`src/test/api/comment-width.server.test.ts`).
- Something to dispose (a scope, a subscription) with `using`, not `try` and `finally`: `using scope = dialogs.scope();`.
- Constants: a number, a boolean or a short string (an id, a key, a name) with a fixed value at the top level of a module is
  named in CONSTANT_CASE. Nothing else is:
  - A source text (a stylesheet's CSS, an SVG, markup) is camelCase.
  - Objects and arrays of fixed data (lookup tables, lists, a default theme) are camelCase and `readonly`: `as const`
    (before a `satisfies`: `as const satisfies …`), or a type annotation with `readonly` where the type is wider than
    the literal.
    - One that reaches the app (a prop's default, as the shared `[]` of every element; an object the public API gives) is
      made through `constant(…)` (`components/shared/utils.ts`): it freezes the value deeply, so a change by the app
      throws, and its type is that of the literal. Not for the rest: a call at the top level of a module is a side
      effect to a bundler, which then keeps the value also where nothing uses it.
  - So are functions, symbols, objects with behavior (an adapter, a context), local variables and class fields, also
    `static readonly` ones (like the browser's `formAssociated`, `observedAttributes`).
  ```ts
  const ERROR_ID = 'error';
  const clearIcon = '<svg viewBox="0 0 24 24">…</svg>';
  const defaultPageSizes = [25, 50, 100, 200, 500] as const;
  const statusIcons = { ready: 'file', done: 'done' } as const satisfies Record<Status, Icon>;
  const noItems = constant<readonly MenuEntry[]>([]); // a prop's default: the app gets it
  ```
- "Not set" in plain objects (configs, items) and React props: an optional field, left out (`maxFiles?: number`), so
  `undefined`. `null` only for an argument that is always passed and explicitly has no value. Never a magic number (`-1`,
  `NaN`). An element's properties: see "Custom elements".
  - `exactOptionalPropertyTypes` is on: `label?: string` may be left out, but not be given as `undefined`. Where an app may
    pass on what it does not have, the type says so (`label?: string | undefined`): options, items, a change of some values
    (`OptionalValues<Theme>`). The React components' own props have it by `ElementProps`.
- Class members are public or `#private`, never the TypeScript `private` or `protected`.
- `readonly` where useful: arrays in public types (`readonly T[]`), class fields that are never reassigned. Not for props or
  local variables.
- Empty lines separate the groups of statements in a block; a statement over several lines starts a group of its own:
  ```ts
  const user = useUser();
  const orders = useOrders(user.id);

  const total = orders
    .filter((order) => order.status === 'open')
    .reduce((sum, order) => sum + order.amount, 0);
  ```
- Named exports only, never `export default`, and never `export` on a declaration. Per file at most one `export type { … }`
  and one `export { … }`, directly after the imports.
- The public API is exactly what the entries export. Everything else is internal.
- Relative imports end in `.js`, also for `.ts` and `.tsx` files; a folder by its index (`'./api/index.js'`). So it works
  with every setup, also without a bundler. Not for imports with their own extension (`./styles.css`).
- Imports in three groups, an empty line between them: the packages of npm and Node, `picoui` itself (in the explorer's
  examples), the relative ones. Sorted by module, an `import type` before the value import of the same module. Biome does it
  (`npm run format`).
  ```ts
  import { useMemo } from 'react';

  import { TextField } from 'picoui/react';

  import { users } from './data.js';
  import type { User } from './user.js';
  ```
- An import statement over several lines has an empty line before and after it, like every statement over several
  lines: it never touches another import or the code.
  ```ts
  import { useMemo } from 'react';

  import { Button, TextField } from 'picoui/react';

  import { users } from './data.js';
  ```

## Custom elements

- Tags: `picoui/all` and `picoui/<element>` register `<ui-…>`, only when the app imports them. The main entry registers
  nothing. An element the library needs inside is registered as `internal-<name>-<n>`, `n` the first free number.
  - No scoped registry (`new CustomElementRegistry()`): jsdom does not support them, so the tests could not run.
- One name per element in every form: the class `TextFieldElement`, the tag `<ui-text-field>`, the React and Vue component
  `TextField`. Never a global name like `Element`; the one exception: the component `Text` (`<ui-text>`), as in
  every UI library, though it shadows the DOM's `Text` where an app imports it.
- An element's API is declared before it is implemented: a `declare class` with its TSDoc in
  `src/main/api/elements/` (its description, properties with their defaults and attributes, methods, slots, parts and
  events; no implementation), which the element's class implements. The class's config says nothing of it again. See
  `AGENTS.md`, "The elements' declarations".
- The part of an element's main box is named `base`, in every element: the one inner box that draws its look (a
  badge's pill, a card's surface, a button's native button, a dialog's surface, the file upload's frame). So an app
  styles any of them without looking the name up: `ui-card::part(base)`. The other parts are named after what they
  are (`header`, `heading`, `footer`).
  - None where there is no such box: an element that is its own box (the heading, the text, the layout elements),
    and one whose look is several boxes side by side (the tabs' list and panels).
- "Not set": a property returns the value with its meaning; `null` only where no value exists.
  - `string`: `''`. `boolean`: `false`, the attribute missing. A set of values: its default (`density`: `'normal'`).
  - `number` with a meaning for "not set" (a limit, a count): that value as the default, no minimum `0`, no maximum
    `Infinity`. `Infinity` removes the attribute; a missing or invalid attribute is the default.
  - `number` without one (a field's value, a chosen index): `number | null`.
  - An object or a function: `null` for none, like `onclick` and `form`.
  - An invalid value: the setter throws a `RangeError`, like `input.maxLength = -3`.

## CSS and themes

- No CSS custom properties (`--…`): the library neither defines nor requires any. The only ones it reads are in its ready
  themes, each with a fallback: the design language's `--ui-*` tokens in the default one, Fluent UI's and Mantine's in theirs
  (see `AGENTS.md`, "Exceptions to the conventions").
  - Values come from the theme (a JS object), put into the CSS by script, or are plain values or a local calc.
  - A value only known at run time is set as the real CSS property inline (`style.gridColumn = '3 / span 2'`).
- Placeholders in a stylesheet source: `var(--ui-…)`, e.g. `var(--ui-text-color)`. Script replaces each by a value
  before the browser sees the CSS: no custom property at run time, and valid CSS for editors and formatters.
  - The name is a theme key's (`textColor`), never a token's (`--ui-color-text`); none has a fallback. A token of
    the design language is read only by the default theme's values, with its fallback.
- Ready themes are functions, never exported constants: `createTheme(theme?)`, `createFluentTheme(theme?)`.
  The argument is put on top of the theme's values (an `undefined` key hides nothing); a new object each call.
- Theme keys: `<area><state><cssProperty>` in camelCase, the full name of the CSS property they set last; no area for the
  whole: `textColor`, `borderRadius`, `buttonHoverBackgroundColor`, `dialogBorderRadius`.
  - A part that is only a line, a ring, a bar or a mark ends in `Color` (`dividerColor`, `focusRingColor`).
  - A choice between layouts is an enum named after what it chooses (`selectionMarkPosition: 'start' | 'end' | 'none'`).
  - An icon whose color the theme sets is a CSS image (`url(…)` of an SVG), drawn as a `mask` filled with its color.
- The icon of a menu of more actions, three dots in a row (⋯, "meatballs") or in a column (⋮, "kebab"): always the
  one with the large dots, each a small circle (radius 1 of 24, with the icon's stroke around it: Tabler's `dots` and
  `dots-vertical`), never three points of the line (`M5 12h.01`). In the library, the explorer and every app alike.
- The explorer's CSS, and any other without shadow DOM: BEM, the block as the prefix of everything (`explorer__page`), also of
  keyframes and container names.
- A stylesheet's text in the code is marked as CSS: `/* css */` before the template, or the tag `css`. Editors color it, and
  the build compresses only what is marked.
- Sizes in the library's CSS: `em`, never `rem`; `px` for borders. Every host has the theme's `largeFontSize`
  (`font-size: var(--ui-large-font-size)`, 16px), so there `0.5em` is 8px. A smaller text gets its font size on the text
  itself, not on the box around it. Where a box holds its text directly, its `em` are the text's. `rem` only in the themes' font
  sizes, and in the explorer's pages.
- Native CSS nesting, two or three levels; no preprocessors. Full BEM names (no `&__element`).
- State as attributes (`data-*`, `inert`, `hidden`), not as conditional inline styles. No inline styles where a stylesheet
  can do it, no `!important`, never remove focus outlines.
- Every scroll area has `overscroll-behavior: none` (sideways-only ones `overscroll-behavior-x: none`).
- A line (a divider, a guide line, a frame, a mark) is a border, on an element or pseudo-element without a width or
  height of its own (`width: 0; border-inline-start: 1px solid …`); what marks it while active, an outline. Never a
  box of `1px` with a background, a background image or a shadow: the browser draws only borders and outlines in
  whole device pixels, so only they are as thick at every place and zoom. Not a bar that moves (a loading bar, a
  field's focus line).

## The design language

The look of picoui's elements: `design-language/design-language.css` (plain CSS), and `demo.html`, every class and token
on one page, opened straight from the file system.

- It is the master of the tokens (`--ui-*`). The default theme (`themes/default.ts`) reads them, with their values as its
  fallbacks.
- The explorer has none of its own: its CSS reads the theme's values (see `AGENTS.md`, "Explorer").
- The rules for changing it are in the header of `design-language.css`.

## Texts and languages

- The app gives an adapter for its i18n system: `I18nAdapter` (`src/main/api/common/i18n.ts`, with its description). picoui names no
  i18n library.
  - The date picker has a copy of that type in its own `api/i18n.ts` (it imports nothing from the rest). A change is
    made in `src/main/api/common/i18n.ts` first, then there, in the same step.
  - `translate` gives `null` when there is no translation, and picoui uses its own English text.
  - How the app gives it: the app root (`i18n`). An element subscribes to
    `onChange` while it is connected.
- Without an adapter: English texts and `en-US` formatting. The page's language (`<html lang>`) and the browser's are never
  read.
- The namespace: `ui`. Keys: flat camelCase, no dots (a dot is a path in some i18n libraries),
  prefixed by the part they belong to (`searchPlaceholder`, `loginOr`); general ones without a prefix (`loading`, `retry`).
- The English texts are the master (`texts/en.ts`): plain functions of their values and the locale.
  ```ts
  tooShort: ({ count }: { count: number }, locale: string) =>
    `Please enter at least ${number(count, locale)} ${count === 1 ? 'character' : 'characters'}.`,
  ```
  - Only what MessageFormat 2's stable functions can express: values, numbers, and English's two plural forms.
  - The values go raw to the adapter (numbers); one that drives a plural is named `count`. Except what MessageFormat 2
    cannot format with its stable functions (a date, a file size, a list): picoui formats it in the adapter's locale
    (`Intl`) and passes it as a string.
- The translations: MessageFormat 2 messages as JSON, a file per language in `locales/` (`en.json` too), derived from the
  master by hand, with a test that their keys and variables match. Exported as they are (`picoui/locales/de.json`).
  ```json
  { "items": ".input {$count :number} .match $count one {{{$count} item}} * {{{$count} items}}" }
  ```
  - Only the stable functions (`:number`, `:integer`, `:string`, `:currency`, `:percent`, `:offset`). A number that must not
    be grouped (a year): `{$year :integer useGrouping=never}`.
  - The package has no implementation of MessageFormat: the app's i18n renders the messages.

## React

- Function components and hooks only. A component that an entry exports has an explicit return type (`: ReactElement`),
  others none.
- The props' type is always a named `<Component>Props`, one prop per line, right above the component, which destructures it.
- A prop that takes the content of a slot is named like the slot where that name says what goes there (`icon`,
  `actions`, `footer`, `logo`). A slot named after a place or a state (`start`, `end`, `top`, `bottom`, `empty`) says
  only where or when: its prop has `Content` after the name (`startContent`, `emptyContent`). The slots keep their
  names, in markup and in Vue.
- `react`, `react-dom`, `vue` and `lit` are optional peer dependencies: the app has one of each.

## Versions

- Semantic Versioning, `MAJOR.MINOR.PATCH`; the version in `package.json` without a `v`, the git tag with one (`v1.2.124`).
- Between releases: the next version with `-SNAPSHOT` (`1.2.125-SNAPSHOT`), never tagged and never published:
  `package.json` has `"private": true`, so npm refuses to.
- A pre-release has a label and a number, also the first: `1.2.125-beta.1`. The labels in their order: `alpha`, `beta`, `rc`.
- A release, in this order:
  1. The version without `-SNAPSHOT`, and no `"private": true`.
  2. One commit, `Release v1.2.124` (optionally with a note: `Release v1.2.124: faster tables`), with an annotated tag of the
     same message: `git tag -a v1.2.124 -m "Release v1.2.124"`.
  3. `npm run build`, then `npm publish`.
  4. The next version with `-SNAPSHOT` and `"private": true` again, a commit of its own: `Start v1.2.125-SNAPSHOT`.
- A tag is never moved or reused, nor is a published version: a wrong release gets the next version.
