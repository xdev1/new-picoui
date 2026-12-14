# The file upload

A file upload custom element, without any framework, in its own folder of `@local/picoui` (`src/main/components/file-upload/`),
with its own factory (`createFileUploadClass`), theme (`FileUploadTheme`), texts (namespace `fileUpload`) and entries
(`@local/picoui/file-upload`, `/file-upload/react`, `/file-upload/themes`): it takes nothing of picoui's provider,
theme or texts. The rules, the stack and the commands are picoui's (`AGENTS.md` of the package); this file adds the
file upload's own.

## Working rules

- `src/main/components/file-upload/api/` holds the API types, types only, with TSDoc comments (`typescript.md`): read by the documentation
  site's API tables (the root's `AGENTS.md`); `i18n.ts` a verbatim copy of the types in `frontend/i18n.md`.
  - Each API decision changes only these files.
  - `base.ts` (`FileUploadElement`, `FileUploadClass`, `FileUploadClassConfig`, `FileUploadDensity`, `FileUploadDropzonePosition`,
    `UploadFunction`, `UploadParams`, `FileItem`, `FileStatus`, `FileRejection`), `theme.ts` (`FileUploadTheme`), `texts.ts` (`FileUploadTextKey`, `FileUploadParams`, read from the English texts), `i18n.ts` (`I18nAdapter`, `TextParams`); no barrel: the entries list them.
  - The types of the component have the package's prefix (`FileUploadDensity`, `FileUploadTheme`); `Upload…`
    only for the act of uploading (`UploadFunction`, `UploadParams`).
  - The React entry's own types: `src/main/components/file-upload/react/api.ts` (`FileUploadComponentConfig`, the config of
    `createFileUploadComponent`; `FileUploadProps`), in the add-on's folder: the React wrapper is an add-on, removable in one piece;
    `src/main/components/file-upload/react/index.ts` re-exports `../index` and them.
  - `FileUploadComponentConfig` lists its members itself (`theme`, `styles`, `useI18n`), not as an `Omit` of the class
    config: every option in view, and a new member of the class config is a decision for React too.
  - Both entries export the types flat (`typescript.md`): `import type { FileItem } from '@local/picoui/file-upload'`;
    `/react` has the React types too.
    - Do not use namespaces.
- The user's documentation: `docs/file-upload.mdx`, its page on the documentation site (see `packages/docs/AGENTS.md`): what it
  is, live examples (`docs/file-upload-example.astro`, the element with its attributes as props;
  `docs/file-upload-react-example.tsx`, the React component; both with the made-up upload of `docs/fake-upload.ts`),
  the quick start, uploading, limits, forms, the look, React, languages, and the API tables (`<ApiReference
  package="picoui" elements={['FileUploadElement']} entries={…} />`: TypeDoc's JSON of its three entries, `typedoc.json`; the
  element's attributes, events, slots and parts from its Custom Elements Manifest).
  - The element class's JSDoc (`FileUploadElementBase`) lists its slots (`@slot`), parts (`@csspart`) and events
    (`@event`): a new slot, part or event goes there too, in the same step. `custom-elements-manifest.config.mjs`:
    the analyzer's config, with a small plugin for the `as const` list of `observedAttributes`.
  - A change of the public API changes the page and the TSDoc comments too, in the same step.
- Always add behavior details we decide (also small ones) to this spec, in the same step as the code.

## Stack (decided)

- No framework: a vanilla Custom Element. React only in the entry `@local/picoui/file-upload/react` (picoui's optional
  peer, `>=19` for `ref` as a prop); React is never passed in via the config.
- Tests (picoui's Vitest projects): `jsdom` (`*.test.ts(x)`, the React wrapper with `@testing-library/react`),
  `browser` (`*.browser.test.ts(x)`: form association), `server` (`*.server.test.ts(x)`, plain Node: server rendering
  of the React wrapper, `renderToString`).

## Project layout and commands

- `src/main/components/file-upload/api/`: the spec (types only, see the working rules).
- `src/main/components/file-upload/core/`: plain TypeScript, no DOM rendering.
  - `store.ts`: `FileUploadStore`, all state and behavior (validation, list, queue, abort), with `subscribe` and
    `getItems`. It calls its listeners only when the list really changes.
  - `accept.ts` (the `accept` matcher), `texts.ts` (`createLocalizer`: the texts via the `I18nAdapter`, else the
    English ones, and sizes formatted in its locale), `view.ts` (hints, status text,
    actions per status), `preview.ts` (object URL for image previews), `utils.ts`
    (`clamp`, `constant`: the constants of `typescript.md`, also used by the tests and the demo).
- `src/main/components/file-upload/element/`: the custom element.
  - `create-file-upload-class.ts`: the factory (the public entry).
  - `file-upload-element-base.ts`: `FileUploadElementBase`, the internal base class (attributes, properties, shadow DOM, rendering of the list,
    tooltip, preview dialog, focus).
  - `styles.ts`: the CSS (a template string with the theme values put in) and the shared stylesheet.
    `DEFAULT_THEME` is in `themes/default.ts`.
  - `icons.ts`: the SVG icons (Tabler, with the license notice, including Tabler's `upload` for the drop area).
- `src/main/components/file-upload/texts/en.ts`: the English (en-US) texts as functions of their values and the locale (typed), the library's
  default and the master.
- `locales/file-upload/` (of the package): the translations as MessageFormat 2 messages (`en.json`, `de.json`), derived from the master, by hand (or the AI)
  after every change; exported as they are (`@local/picoui/locales/file-upload/de.json`), no part of the build.
- `src/main/components/file-upload/index.ts`: the public API (`createFileUploadClass` and the types, flat).
- `src/main/components/file-upload/react/`: the React wrapper, the subpath `@local/picoui/file-upload/react` (built as `dist/file-upload-react.js`, the main entry as `dist/file-upload.js`).
  - `index.ts` exports `createFileUploadComponent` and the types (the main entry's and `api.ts`), flat.
  - `create-file-upload-component.tsx`: the factory. `client.ts`: the DOM part (the element class, the internal adapter
    setter), loaded with `import()` on the first mount, so the wrapper can be imported on the server.
- `src/main/components/file-upload/themes/`: the ready themes, the subpath `@local/picoui/file-upload/themes` (`dist/file-upload-themes.js`, like the
  data table's): functions (`css.md`), `create<Variant>FileUploadTheme(theme?: Partial<FileUploadTheme>)`, the
  variant's values with the given keys on top (an `undefined` key hides nothing), a new object each call; for the
  element and the React component. Their values are internal constants (`constant<FileUploadTheme>({ … })`).
  - `index.ts` exports them; `default.ts`: `createFileUploadTheme()` (its values `DEFAULT_THEME`, the theme without a
    config, also used by the element and the React placeholder).
  - No theme of a UI library: it belongs to that library's tier-2 package (the Mantine one:
    `createMantineFileUploadTheme()` of `@local/mantine-kit/themes`). An app on another library maps the theme object
    itself.
  - An entry for i18next: not here (a tier-1 package names no i18n library, `i18n.md`); an adapter over the app's
    i18next for every tier-1 package belongs to `@local/mantine-kit`.
  - The demo's `acme-upload` is `createFileUploadTheme({ … })`.
- `src/test/components/file-upload/`: the tests, in the folders of what they test.
  - `core/accept.test.ts`, `themes/themes.test.ts`, `texts/texts.test.ts` (the JSON's keys and placeholders against
    the master, the English functions).
  - `element/file-upload-element.test.ts`: the whole element (with the store and the view).
    `element/file-upload-element.browser.test.ts`: form association.
  - `react/create-file-upload-component.test.tsx` (jsdom), `react/create-file-upload-component.server.test.tsx`
    (Node).
  - picoui's `src/test/setup.ts` has its polyfills too (popover, modal dialogs, `URL.createObjectURL`).
- `src/demo/file-upload/`: the demo, the page "File upload" of picoui's demo (`<ui-file-upload-demo>`).
  - `file-upload-demo.ts`: the custom element's demo as a light DOM custom element (see "Demo element" below), the
    "Vanilla" side of its page; `file-upload-react-demo.ts` (`FileUploadReactDemo`, `<ui-file-upload-react-demo>`):
    the React component's, the "React" side (its React root lives while it is connected). The custom element's
    demo, plain HTML and TypeScript: the switches of the component
    (the behavior of the fake server, accept, max. file size, max. files, parallel uploads, multiple, manual upload,
    previews, remove done, density, dropzone, required, disabled), below them two elements side by side (default look with a `<label for>` of the
    page, and `acme-upload` with its own theme, styles, a `::part()` rule, a `prompt` slot and its own label), each in
    a `<form>` (`name="attachments"`) with a line with the state of its list and a submit that shows what the form
    sends. The fake server (`upload.ts`) answers with an id. `format.ts`: the state line and the sent values.
  - `react/react-demo.tsx`: the React side (`mountReactDemo(container)`, returns the unmount). Two columns, each with its
    own language (a React context read by `useI18n`, adapter `createLocaleI18n`), a `required` switch and a
    `<form>` whose submit shows the `FormData`. The second one has a JSX label and fills the `prompt` slot.
  - `demo.css`: only what is specific to this demo.
- Its design language is picoui's demo's (`src/demo/ui/ui.css`); its switches and buttons are picoui's elements
  (`<ui-select-field>` with `<ui-option>`, `<ui-switch>`, `<ui-button>`; on the React side `SelectField`,
  `Switch`, `Button`), never native controls.

## Code rules

- "Not set": the rule of `typescript.md`.
  - The string properties (`accept`, `name`, `label`, `error`) are `''`; the setter sets the attribute, also to `''`,
    like `<input>`.
  - `maxFiles` and `maxFileSize`: whole numbers >= 0, `Infinity` by default (no limit); `Infinity` removes the
    attribute. `maxParallel`: a whole number >= 1, `3` by default. A missing or invalid attribute is the default; an
    invalid value throws a `RangeError`. `0` is a real limit (`maxFiles = 0`: no file allowed).
  - `upload`: `UploadFunction | null`, `null` by default.
  - The React props are optional; a prop that goes away sets the default (`Infinity`, `null`, `''`).
- Runtime dependencies: none so far.

## CSS guidelines

- The CSS lives in `src/main/components/file-upload/element/styles.ts` as a template string, with the theme values put in when a class is created.
- No CSS custom properties (see `css.md`): values put into the CSS directly (from the `theme` config), `::part()`
  and plain CSS.
- Never rely on the tag name: `:host`, not the tag.
- Sizes, spacings and font sizes in `em`, never `rem` (`em` scales with the theme's `fontSize`, `rem` does not).
  - `em` is relative to the element's own font size: on a small text (6/7 of the base) the values are larger to get
    the same spacing. Icons are sized in `em` too (their `width`/`height` attributes are only a fallback).
  - Not for borders and outlines (`px`) and not for theme values.
- Native CSS nesting, no preprocessors. No inline styles, no `!important`, never remove focus outlines.
- State with attributes: `data-*` (`data-dragging`, `data-status`, `data-tooltip-anchor`), `inert`, `hidden`.
  - Our rules set `display`, so `.root [hidden]` (last, and more specific than the `.x` rules) restores
    `display: none`.
- Responsive rules are container queries on the element's own width (`@container file-upload (…)`), never media
  queries on the screen width. They come directly after the default rules they change.
- Colors only from the theme (defaults in `DEFAULT_THEME`), with `light-dark()` for both color schemes. Dark mode
  follows the `color-scheme` of the page.
- Native controls (`button`, `progress`), styled by us. Our own tooltip instead of `title`.

## Design decisions (decided)

- The component does not talk to a server itself. The app gives it an upload function (like `source` in
  the data table), so there are no URLs, headers or chunk settings in the API.
  - `upload({ file, signal, onProgress })` (`UploadParams`, one object: members are taken as needed and added without
    breaking) is called once per file and returns a promise. The component only tracks the
    state of each file.
    - The promise may resolve with a string (e.g. a server id): the form value of the file (see form association).
  - `signal` is an `AbortSignal`: the component aborts it when the user cancels a file, and when the element is
    removed from the page.
  - `onProgress` takes a fraction from 0 to 1.
  - Chunking, retries, resuming and headers are the business of the app's function (e.g. inside a helper).
- The component is a vanilla Custom Element (no Lit, no other framework). The demo is vanilla too, except its React
  tab.
  - Shadow DOM (open). Styling from outside with `::part()` (plus the `theme` and `styles` config, see below), and
    `<slot>`s where the app can put its own content.
  - Slots (each with default content, replaced only when the app fills it): `icon` (the icon of the drop area),
    `prompt` (the text of the drop area, before the "Browse" button), `limits` (the hints in the drop area), `label`
    (our own label, default: the `label` attribute) and `error` (the error text, default: the `error` attribute). The rows of the list are not slots.
  - Configuration: simple values are attributes (kebab-case, e.g. `max-files`) reflected to properties (camelCase,
    e.g. `maxFiles`). Functions (`upload`) are properties only.
  - We never register the element. The app gets its class from the factory `createFileUploadClass(config?)` and
    registers it itself, with its own tag name, in the global or a scoped registry.
    - The config is per class, not per instance (e.g. the styles are built once and shared with `adoptedStyleSheets`).
      Without a config, the defaults apply (English texts, default styles). The config contains `theme`, `styles` and `i18n`
      (see below).
    - Usual usage: a one-line subclass, so the app's class is a value and a type at once:
      `class AcmeUpload extends createFileUploadClass({ ... }) {}`, then
      `customElements.define('acme-upload', AcmeUpload)`.
    - No base class is exported as a value. A type for the instance (`FileUploadElement`) is exported only for
      generic code that works with any variant (e.g. the React wrapper).
    - The code never relies on the tag name (use `:host`, not the tag, in CSS).
  - Styling config (per class):
    - `theme` (type `FileUploadTheme`): typed values (colors, radius, fonts) that are put straight into our CSS when
      the class is created. Always complete (every token required): an app's theme starts from a ready one,
      `createFileUploadTheme({ progressColor: '…' })` (`@local/picoui/file-upload/themes`), or a UI library's from its kit; without a `theme`, the default. So the base is explicit and the config's theme is
      not merged inside the element; a new token comes with the ready theme. Our themes' values are written `constant<FileUploadTheme>({ … })`: the literal is checked against the type,
      a misspelled key too. No public CSS custom properties, so no token names and no prefix. Every color is a
      string, for both color schemes: `light-dark()` where they differ (no `{ light, dark }` object: one form, and a
      design system's variables follow the color scheme already). Values may be `var(...)`:
      the variables of the app's design system are inherited into the shadow DOM.
    - `styles`: extra CSS, added after our default CSS in the shadow root.
    - A different look for one area of the page: `::part()` or a second class.
    - Theme values, named by the pattern of `css.md` (`<area><state><cssProperty>`), in alphabetical order in the type
      and in every theme (the area first, so each area stays together):
      - Colors: concrete, one per place they are used, not a few semantic ones (an app can change each place on its
        own; several of them have the same value in most themes). No base colors that the others fall back to: a theme
        shares a value with a plain JS variable. Semantic tokens fit a larger component (the data table); here the
        concrete ones stay few.
        - `textColor` (default: inherited from the page), `mutedTextColor` (the hints, the size, the status text).
        - `borderColor` (the frame, the preview dialog; the divider's value by default), `dividerColor` (the lines between the rows and below the
          list).
        - `focusRingColor`, `focusRingWidth` (default `2px`), `focusRingOffset` (default `1px`; the close button of
          the preview dialog keeps its ring inside, at minus the width). No radius: an outline follows the element's
          `border-radius`.
        - `dragOverBorderColor` and `dragOverBackgroundColor`: the whole frame (`root`, the drop target) while files
          are dragged over it, a state without an area (the DOM's `dragover`). Not `drop…`: that reads like the part
          `dropzone`, the line with "Browse".
        - `buttonBorderColor` (the text buttons), `buttonHoverBackgroundColor` (the text and icon buttons), `iconButtonColor`.
        - `thumbnailBackgroundColor`, `thumbnailIconColor` (the status icon when there is no preview),
          `badgeIconColor` (the checkmark or warning mark on a preview's badge).
        - `progressColor` (the bar, and the pulsing badge while uploading), `progressTrackColor`.
        - `successColor`, `dangerColor`: the statuses `done` and `error`/`rejected` (the status text, the icon, the
          badge); `dangerColor` also for the error text and the invalid frame.
        - `tooltipBackgroundColor`, `tooltipTextColor`, `previewBackgroundColor` (the preview dialog and its close
          button).
      - Radii, concrete like the colors: `borderRadius` (the frame, default `4px`), `thumbnailBorderRadius`,
        `tooltipBorderRadius` (`2px` each by default, the `--ui-radius-sm` of the design language of the demos, see the
        root `AGENTS.md`), `previewBorderRadius` (the preview dialog and the inner corner of its close button; `6px`,
        `--ui-radius-lg`, a dialog's).
      - The default colors are the `ui-*` tokens' values (see `themes/default.ts` for the ones without a token).
        The Mantine theme: half of Mantine's default radius for the three.
      - `buttonBorderRadius` (default `5px`, the `--ui-radius-md` of the design language): all buttons (text and
        icon buttons), except the preview (a thumbnail) and the close button of the preview dialog (in its corner).
      - `fontFamily` (default: inherited from the page) and `fontSize`: the base size (default `0.875rem`). All sizes
        and spacings inside are relative to it (`em`), so it scales the whole element. Names and the prompt use it,
        the small texts 6/7 of it. Names have the normal weight (400), the status text a medium one (500).
    - Parts: `label`, `error`, `root`, `dropzone`, `browse-button`, `limits`, `upload-all-button`, `clear-button`, `list`, `row` (plus
      `row-<status>`, e.g. `row-error`), `thumbnail`, `name`, `size`, `progress`, `status`, `actions`, `action-button`, `tooltip`.
  - Properties set before the element is defined (e.g. by a framework) are taken over when it is upgraded.
  - Tests: Vitest + jsdom with `@testing-library/dom`, queries inside the shadow DOM via `within(el.shadowRoot)`. Small
    polyfills in `src/test/setup.ts` where jsdom lacks something (e.g. popover). Switch to the Vitest browser mode only if
    jsdom gets in the way too often.
  - Demo: plain HTML and TypeScript (no framework, except the React side). The feature switches are picoui's select fields and
    switches, they set attributes and properties on the elements. The page is styled by the design
    language in `src/demo/ui/`, not by the component. Below each element, its state line (listens to `change`, reads
    `items`). The language switch (English, German) sets `<html lang>`; both classes get the demo's `I18nAdapter`
    (`src/demo/file-upload/i18n.ts`: German texts, locale from `<html lang>`, watched with a `MutationObserver`). The
    React side's columns have a fixed locale each (the same file, a `hook` adapter).
  - Demo element (decided): the demo is a light DOM custom element without attributes, so a "meta demo" can combine the
    demos of several components (e.g. with vertical tabs on the left). Rules, for this demo and the demos of other
    components:
    - A class extending `HTMLElement`, exported and never registered: the page registers it under a tag name of its
      choice (picoui's demo as `ui-file-upload-demo`, the root page as `file-upload-demo`).
    - Light DOM, no shadow root: the design language and the page reach into it.
    - Global switches (language, color scheme: they change `<html>`) belong to the page, not to the demo. A demo only has
      the switches of its own component.
    - No fixed ids: ids are generated per instance (the demo may be on a page twice). Page hooks are `data-*` attributes or classes inside the demo, queried within the element.
    - Connect: mounting (e.g. React); disconnect: its cleanup. The markup is rendered once.
    - The components under test are registered once (a guard), with fixed tag names.
    - Its CSS (`demo.css`) is global (light DOM), so every rule is specific to the demo's own content (its components,
      their parts), never a change of the design language.
    - Its two sides are two elements (`FileUploadDemo`, `FileUploadReactDemo`): picoui's demo shows one at a
      time and keeps the chosen one in the URL hash (`#file-upload/react`).
    - The meta demo is the repository's root page: it imports the demo element by a relative path
      (`../packages/picoui/src/demo/file-upload/file-upload-demo.js`), so the file name and the export must stay stable.
  - Entries: `@local/picoui/file-upload`; the React wrapper is `@local/picoui/file-upload/react`.
  - React wrapper: `createFileUploadComponent(config)` returns a React component. Its types come from
    the subpath (`FileUploadComponentConfig`, `FileUploadProps`, with all of the main entry's).
    - The call has no side effect and needs no DOM (it also works on the server).
    - The first mount on the client loads the element code (`import()`), creates the class and registers it, under the next free generated tag name
      (`internal-file-upload-<n>`). No `tagName` in the config: tests and CSS use the props (`className`, `id`,
      `data-*`), and a taken name would be a way for the registration to fail.
    - The element is rendered only on the client (after mount), the server renders a placeholder of the same height.
      So the generated tag name never causes a hydration mismatch. A failed registration (e.g. the element's code not loading) is
      thrown during rendering, so an error boundary gets it.
      - The placeholder: an empty `div` with the same `className`, `style` and `id`, `aria-busy="true"`, and the
        `min-height` of the empty element (the drop line only, computed from the theme's `fontSize` and the `density` prop).
    - Localization: `useI18n?: () => I18nAdapter` (`frontend/i18n.md`), called in the component on every render, so
      each instance can follow the nearest provider (a React context), with nothing extra at the place of use. A
      global adapter: `useI18n: () => i18nAdapter`. Without it: the English texts.
      - The wrapper sets that adapter on its element through a hidden, internal per-instance mechanism (not public
        API): the element class has none, and the element subscribes to its `onChange`.
    - The props (decided): one camelCase prop per element property (`upload`, `accept`, `maxFiles`, `maxFileSize`,
      `maxParallel`, `multiple`, `manualUpload`, `previews`, `removeDone`, `disabled`, `name`, `required`), plus `lang`,
      `onChange(items)` (gets `items` directly; the native event stays reachable via the ref) and `ref` to the element
      (`FileUploadElement`, a plain prop as in React 19). Uncontrolled.
      - The wrapper sets the properties itself (not through React's handling of custom elements), and only those that
        changed, because every change renders the list of the element again. A prop that goes away sets the property
        back to its default (`maxParallel`: the attribute is removed).
    - `bind` (decided): a field of the app's form engine, `FieldBinding<readonly string[]>` (a copy of
      `@local/picoui`' type in `react/api.ts`, the same shape, so one engine's bindings fit both). Its `name`,
      `required`, `label` and `error` (an empty one is none) go beneath the props (a prop given wins); on every
      `change` its `onChange` gets the results of the `done` files (before the prop's `onChange`), its `onBlur` is
      called when the focus leaves the element. Its `value` is not read (files cannot be made from results); a form's
      reset empties the element itself. The element's own messages show only after an `invalid` event, so in a form
      with `novalidate` only the app's `error` shows, until the app calls `reportValidity()` (e.g. for a bad input:
      failed or unfinished files).
    - The slots are `ReactNode` props (`label`, `prompt`, `icon`, `limits`), rendered into the element with `slot="…"`. Not set:
      the default content.
    - Other attributes that pass through to the element (typed explicitly): `className`, `style`, `id`, `aria-*`,
      `data-*`.
  - Types: in `src/main/components/file-upload/api/`, exported flat by each entry: `import { createFileUploadClass, type FileItem } from '@local/picoui/file-upload'`. No namespaces, no `/types`
    subpath. The instance type is `FileUploadElement`.
  - Boolean attributes switch something on, so every boolean defaults to `false` (HTML convention). Positive names, no
    verbs (like `<video controls>`):
    - `multiple`: several files (default: one file, like the native file input).
    - `manual-upload` (`manualUpload`): files wait as `ready` (default: upload right away).
    - `previews`: thumbnails of images (default: off).
    - `remove-done` (`removeDone`): uploaded files leave the list by themselves (default: they stay until removed).
    - `disabled`.
  - `density` (decided): `'compact' | 'normal' | 'comfortable'` (type `FileUploadDensity`), an
    attribute reflected to the property, and the React prop `density`. Default `normal`, like the data table.
    - Only the vertical padding changes (the rows of the list and the drop line). Text and controls keep their size
      (the theme's `fontSize` scales those).
    - `compact` is the look so far. `normal` and `comfortable` add room.
    - The vertical padding (`DENSITY_PADDING` in `styles.ts`): rows 0.286em, 0.571em, 1.143em (the data table's
      4px, 8px, 16px at 14px), the drop line 0.571em, 0.857em, 1.429em.
    - A missing or unknown value is `normal`. The element puts the value on `root` as `data-density`. A change only
      sets that attribute: the list is not rendered again, and there is no `change` event.
    - The React placeholder takes the height of the empty element in its density (a browser test checks both).
  - `dropzonePosition` (decided): `'top' | 'bottom'` (type `FileUploadDropzonePosition`), where the dropzone (the line
    with "Browse", the part `dropzone`) is: below the list (`bottom`, the default) or above it; the attribute
    `dropzone-position`, reflected, and the React prop. A missing or invalid attribute is `bottom`, an invalid
    property throws a `RangeError`. On `root` as `data-dropzone-position`; only CSS (the grid's areas, the list's line
    on the dropzone's side), the DOM order and so the Tab order stay. In the demo: the "Dropzone" switch.
  - A plain `change` event (like `<input>`, bubbling): it only says that the list changed (see `change` below). The app
    reads the list from the read-only property `items` (`readonly FileItem[]`, not `files`, to avoid confusion with
    `input.files`). The `change` event of the inner `<input>` stays inside the shadow DOM.
  - Localization: the `I18nAdapter` of `frontend/i18n.md` (a verbatim copy in `src/main/components/file-upload/api/i18n.ts`), a value in the
    class config: `createFileUploadClass({ i18n: i18nAdapter })`, the same adapter for every element of the class.
    - `translate('fileUpload', key, params, locale)`: `key` a `FileUploadTextKey`, `params` raw numbers (`count`, `percent`),
      `null` for a text without values; `size` and `types` come formatted (a size with its unit chosen by magnitude, a
      list: MessageFormat 2 cannot format them). `null` from the adapter: the English text (`src/main/components/file-upload/texts/en.ts`), formatted in
      the adapter's locale.
    - `currentLocale()` is read once per render, for `Intl` (sizes, numbers). An invalid tag falls back to `en-US`.
    - `onChange`: the element subscribes while connected (and unsubscribes when disconnected). A notification
      refreshes every text, accessible name and formatted size; list, uploads and focus stay. On connect the texts are
      refreshed too.
    - Without an adapter: the English texts, formatted in `en-US`.
    - The translations: MessageFormat 2 messages, `locales/en.json`, `locales/de.json`, which the app loads into its i18n under the
      namespace `fileUpload`.
  - Icons: the SVGs of the Tabler icons, copied into `icons.ts` (with the MIT license notice), no icon dependency. The
    drop area shows Tabler's `upload` (a tray with an arrow up), with a thinner stroke (1.5).
  - Controls: native `<button>` and `<progress>`, styled by us. Icon buttons keep their `aria-label` and get our own
    small tooltip: a `popover="manual"` element with `role="tooltip"`, shown on hover and on keyboard focus, placed with
    CSS anchor positioning. Where anchor positioning is missing, the tooltip is not shown (the buttons keep their
    `aria-label`). No `title`.

## Requirements (drafted by Claude, not discussed yet)

These are the first proposals behind `src/main/components/file-upload/api/` and the element. Each one can be changed.

- Adding files:
  - A "Browse" button (which opens the file dialog) and drag and drop. The whole element is the drop target (also the
    list). While files are dragged over it, `data-dragging` is set on `root` and the whole element is highlighted.
  - One layout (`fontSize` scales it): a table with one line per file (thumbnail, name, size, progress bar, status,
    actions; the columns of all rows line up via subgrid), and below it (or above it, `dropzonePosition`) one line (the dropzone) with a small arrow, the
    prompt, "Browse", the hints (right) and "Upload all". Empty, only that line is shown, about as high as an input.
    - Narrow (the element itself narrower than 60em, a container query): two lines per file. The first one with the
      thumbnail, the name, the size and the buttons, the second one with the progress bar (filling the line) and the
      status. The columns still line up. The breakpoint is fixed: `styles` can only add rules for a wider one (the
      container is named `file-upload`), not switch ours off.
    - Because of the container query, the element takes its width from outside (as a block it fills its parent; as a
      flex or grid item it needs a width or has to grow).
    - Never lower than the empty element (the dropzone only, `emptyHeight` of `styles.ts` per density, the
      `min-height` of `:host`; the React placeholder's height too): a height limit that leaves less (a flex item
      that shrinks) only takes the list's room, the dropzone stays inside the frame.
    - Height: as high as its content, unless the element has a height limit (e.g. `max-height`, or a height as a flex
      item). Then the list scrolls (`overflow: auto`; `overscroll-behavior: none`: no bounce at its
      ends, and the page does not scroll on) and the line below it (drop area, "Clear", "Upload all") stays
      visible: the element is a flex column (label, frame), the frame's list row is `minmax(0, auto)`.
  - `multiple` (default `false`). Without it, the file input takes one file, and a newly added file replaces the current
    one: its upload is aborted and it disappears from the list.
  - The same file can be chosen again (the input is reset after each choice).
  - Folders, paste and a separate camera input are not part of it for now.
- Validation, per file, when it is added. The first failing check wins:
  1. `accept`: like the `accept` attribute of a file input: a comma-separated list of extensions (`.pdf`), MIME types
     (`application/pdf`) and wildcards (`image/*`). Extensions are compared without regard to case. Empty or missing
     accepts everything. The same string is given to the file input.
  2. `maxFileSize` in bytes.
  3. `maxFiles`: the number of files in the list that are not rejected. A rejected file does not count, and removing a
     file gives its place back.
  - A rejected file is not dropped silently: it is shown in the list with its reason (`Rejection`: `type`, `size`,
    `count`), it is never uploaded, and it can only be removed.
  - The limits are shown as hints in the drop area (only those that are set).
  - There is no minimum size.
- The list: every added file is a row with a preview or a status icon, the name (with an ellipsis), the size, a status
  text and the actions. "Upload all" is shown next to the drop area when needed.
  - Status icon (decorative, the status text says the same): a spinner while `uploading` (it stands still with
    `prefers-reduced-motion`), a checkmark in `successColor` when `done`, a warning sign in `dangerColor` on `error` and
    `rejected`, else a file icon.
  - `FileItem`: `id` (stable per added file), `file`, `status`, `progress` (0 to 1), and `rejection` or `error` when
    they apply.
  - Status: `ready` (added, waits for the user, only with `manualUpload`), `queued` (waits for a free slot),
    `uploading`, `done`, `error`, `aborted` (canceled by the user) and `rejected`.
  - Actions per status (icon buttons with a tooltip and an `aria-label`; upload is a play triangle, stop a square, retry
    two round arrows, cancel and remove the same X):
    - `ready`: upload, remove. `queued`: cancel. `uploading`: stop. `error`, `aborted`: retry, remove. `done`,
      `rejected`: remove.
    - Stop does the same as cancel (the file becomes `aborted`); it only has its own icon and label for a running
      upload.
    - The buttons are right-aligned, so remove (always the last one) lines up in every row.
    - Retry starts the upload again with a new signal and progress 0.
  - Text buttons ("Browse", "Clear", "Upload all", decided): all in the same neutral style (border, no fill, the
    `buttonHoverBackgroundColor` on hover), none in an accent color. Their text has the size of the prompt next to them (`1em`). The empty element's height follows (the React placeholder:
    content 1.806em, see `create-file-upload-component.tsx`). They look as harmless as possible, because they will rarely
    match the buttons of the app's component library exactly, and the element is a form field, not the page's main
    action. "Upload all" keeps its icon and its place at the end. An app that wants a prominent button styles it with
    `::part()`.
  - "Clear" (decided): a text button in the drop line, next to "Upload all" (before it). Shown while the list has at least one file. It does the same as a
    form reset: running uploads are aborted, the list is emptied, `change` is fired. No confirmation. The focus then
    moves to "Browse". Text `clear` ("Clear"), part `clear-button`.
  - Only an uploading file shows a progress bar (a native `progress` named after the file) and the percent in the status
    text.
- Uploading:
  - By default, files are queued when they are added. With `manualUpload` they are `ready`, each row has an upload
    button, and an "Upload all" button appears while at least one file is `ready`.
  - `maxParallel` (default 3): at most so many uploads run at a time. The others are `queued` ("Waiting") and start as
    soon as a place is free, in the order of the list.
  - A rejected promise sets `error` (the reason is in `FileItem.error`). A function that throws synchronously counts the
    same. Nothing is logged: the app knows its errors.
  - Canceling, removing and replacing abort the signal and mark the file as outdated: everything the upload reports
    afterwards (progress, resolve, reject) is ignored, also the `AbortError` it typically rejects with.
  - Removing the element from the page aborts all running uploads and marks the running and waiting files as
    `aborted`. Moving it (removed and added again in the same task) keeps them running.
  - Without an upload function (`upload` not set yet) the files wait as `queued` and start as soon as it is set.
  - `onProgress` values are clamped to 0 to 1.
- `remove-done` (`removeDone`, decided): for an app that shows the uploaded files elsewhere (e.g. the attachment
  manager's table below its dropzone). A `done` file stays 2 s (`REMOVE_DONE_DELAY`), then fades out (`data-leaving`
  on its row, opacity in 300 ms, `LEAVE_TIME`; at once with `prefers-reduced-motion`) and leaves the list like a click
  on its remove button (`change`, the focus as for a removed row, its form value goes). `error`, `aborted` and
  `rejected` files stay (the user retries or removes them). Only while on the page; switched off, the waiting ones
  stay. The element's own timers (no store option: the store has no time). Demo: the "Remove done" switch.
- `change` event: fired whenever anything in the list changes (also progress), and not on connect or when only an option
  changes. The app reads `items`, e.g. to enable a "Save" button once every file is `done`.
  - There is no settable file list for now.
- `previews` (default `false`): a thumbnail of image files (an object URL, released when the row goes away or the
  element is removed from the page). Other files show the status icon.
  - On a preview, `uploading`, `done`, `error` and `rejected` show as a small badge in its bottom right corner:
    - `uploading`: a dot in `progressColor` with a ring that grows and fades (it stands still with
      `prefers-reduced-motion`).
    - The others: a circle in `successColor` or `dangerColor` with a checkmark or warning mark in `badgeIconColor`.
    - Decorative, like the status icon.
  - A preview is a button ("Show preview", with the tooltip) that opens the image large in a modal `<dialog>` (at most
    90% of the screen, `aria-label` is the file name) with a close button (the X, "Close preview", flush in the top
    corner of the dialog, without a gap). It closes with Escape, the close button and a click next to the image; the focus goes back to the thumbnail. It
    also closes when the preview goes away (row removed, `previews` off, element removed from the page) and on
    `disabled`. No part for now.
    - Opening and closing are animated (0.3s): the dialog fades in and grows from 95%, the backdrop fades in, and back
      when it closes. Opening is CSS only (`@starting-style`). Closing by the user (Escape, the close button, a click
      next to the image) sets `data-closing`, which plays the transition backwards, and closes the dialog when its
      animations have finished; this works in every browser. Closes the user did not ask for are instant. No
      animation with `prefers-reduced-motion`.
- `disabled`: the whole component is `inert`, and dropped files are ignored.
- Texts (English defaults in `texts/en.ts`, translations via the `I18nAdapter`): every visible text and every
  accessible name. Sizes are formatted with `Intl` (unit style, `1 kB = 1024 bytes`) in the adapter's locale. There is
  no plural handling in the defaults: they are worded so that they do not need it.
- Accessibility: the list is a `ul` with an accessible name, the progress bar has one, and everything works with the
  keyboard (the "Browse" button is the way to add files without a mouse).
  - Label (decided): as flexible as reasonable, both ways work.
    - Labelable from outside, like an input: `<label for>`, a wrapping `<label>`, `aria-label`, `aria-labelledby`. The
      element is a group (`ElementInternals.role`), which the label names. A click on a `<label>` of the element
      focuses "Browse" (not the file dialog). Read-only `labels`, like `<input>`.
    - Its own label, optional: the `label` attribute (reflected to `label`) or the `label` slot, shown above the
      element (part `label`) only when set. Its text names the group (the slot's content is watched). A click on it
      focuses "Browse". For apps without their own fields; apps with a design system label the element themselves.
    - The React wrapper's `label` prop is a `ReactNode`, rendered into the `label` slot.
    - Error (decided; display only): the `error` attribute (reflected to `error`) or the
      `error` slot, shown below the frame (part `error`, `role="alert"`, the danger color; the frame gets the danger color
      too, `data-invalid` on `root`) and `aria-invalid` on the element. It does not make the element invalid (like
      Mantine's `error`): the app owns that text (from Zod, the server). The React wrapper's `error` prop is a
      `ReactNode`, rendered into the slot.
    - The element's own validity is shown the same way, in place of the browser's bubble: on the `invalid` event (a form
      submit, `reportValidity()`) it cancels the event (no native bubble) and shows its `validationMessage` as the
      error, until it is valid again. The app's `error` wins over it. The focus is not moved (the text is always
      visible), like any control whose app handles `invalid` itself.
    - Description: not now. Later with the same pattern (attribute, slot, part), without breaking anything.
  - Tooltips show on hover after 500ms (leaving before shows none) and at once on keyboard focus (`:focus-visible`,
    so not after a click or when the focus comes back from the preview dialog), and hide on blur, on leaving and on
    Escape.
  - When the buttons of a focused row change (e.g. "Cancel" becomes "Retry" and "Remove"), the focus moves to the
    first new button. When a focused row is removed, the focus moves to the row that took its place, else the one
    before, else "Browse".
- Not in the first version: chunking, folder upload, paste, removing a file on the server, preloaded files, a controlled
  file list, image resizing, other UI libraries.

## Open

- A large layout (a big drop area above the list), later and only on request: `layout: 'compact' | 'large'` (default
  `'compact'`, so adding it is not breaking). `layout` is the structure; the spacing is `density` (decided, see above).
- Everything above under "Requirements" is a proposal.

## TODO

- Decide the contract for `styles` (the extra CSS in the shadow root): which selectors an app may rely on. Proposal so
  far: only the parts (`[part~='…']`), the documented state attributes (`data-status` on rows, `data-dragging` and
  `inert` on `root`) and `:host(…)` with our attributes are stable; class names and DOM structure stay internal. Then
  also change the demo's `styles` to use a part.
- Form association (`ElementInternals`, decided): the element becomes a form control.
  - Value (decided): for each `done` file, the string its upload resolved with (e.g. a server id), one `FormData` entry
    per file under the element's `name`. A file that resolves without a value adds nothing. The value always mirrors
    the current list: a removed file is no longer in it (it stays on the server; the server treats uploads as temporary
    and keeps only the ids that arrive with the form).
  - Validity (decided): the element is invalid (the form cannot be submitted) when
    - a file is `error` or `aborted` (the user retries or removes it),
    - a file is `ready`, `queued` or `uploading` (its value is not known yet),
    - `required` (new boolean attribute, default `false`) is set and no file is `done`.
    - Flags: `badInput` for failed and unfinished files, `valueMissing` for `required` (`customError` stays for
      `setCustomValidity`, whose message wins). `reportValidity()` shows the message in the error area (part `error`, see Label), not in a browser bubble.
    - Rejected files do not make it invalid. One message (a new text), the first failing check in this order wins:
      `validationFailed` ("Retry or remove the files that failed."), `validationPending` ("Wait until all uploads are
      finished."), `validationRequired` ("Please add a file.").
  - Reset (decided): `form.reset()` aborts all running uploads and removes every file (like an emptied file input),
    and fires `change`.
  - Fieldset (decided): like native inputs. The element is disabled when `disabled` is set or an ancestor `<fieldset>`
    is disabled (`formDisabledCallback`), with the same behavior as `disabled`. The `disabled` property reflects only
    our own attribute. A disabled element is neither submitted nor validated.
  - Members (decided): the native set, with the names of `<input>`: `name` and `required` (attributes reflected to
    properties), read-only `form`, `validity`, `validationMessage`, `willValidate`, and `checkValidity()`,
    `reportValidity()`, `setCustomValidity()`. `name` is `''` when missing, like `<input>`; without a name,
    nothing is submitted.
  - Result (decided): `FileItem.result?: string`, set when the file is `done` and its upload resolved with a string.
    Retry clears it.
- Possible SSR improvements for the React wrapper (later, not breaking): render the empty state on the server as
  declarative shadow DOM (`<template shadowrootmode="open">`) instead of the placeholder. Needs a string renderer of
  the empty state (kept identical to the DOM one), a fixed tag name (a `tagName` in the config), texts on the server (the `hook` only), the
  element adopting the existing shadow root, and a way around React's hydration mismatch for the `<template>`.
