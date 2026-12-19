# picoui

`picoui`: UI elements for any stack, one provider (`<ui-app-root>`: the theme, the
texts) for all of them: form-associated custom elements (the text, textarea, email, password and number fields, the button, the menu button, the select, combo and autocomplete fields,
the date field, the checkbox, the switch, the checkbox and radio groups), the tabs, the context menu, the heading and the text, the layout elements (stack, cluster, flank, grid, center), the form layout, the form section, the status view, the login, the nav tree, the top bar, the cockpit, the app frame, the page header and the tree view, in the design language's look, and their React wrappers (`/react`) and Vue wrappers (`/vue`, see "Vue");
the data table, built from these elements (see "The data table"); the dialogs and the toasts, with these elements as their buttons
(see "The dialogs", "The toasts");
the file upload (see "The file upload"); and the date picker (`<ui-date-picker>`), on the date picker core, an
internal folder of its own (see "The date picker").

## Conventions

How code, styles, texts and docs are written: `CONVENTIONS.md`, beside this file. Read it before changing anything here.

On top of it:

- Names: `picoui` is only the name of the project and the package; no type, function, tag or i18n namespace has it.
  The tags' prefix is `ui-` (`<ui-text-field>`), the provider of the theme and the texts is the app root
  (`AppRootElement`, `<ui-app-root>`; React's `AppRoot`), the theme `UiTheme` (`createUiTheme()`), the i18n namespace
  `'ui'`.
- For any stack: no UI library, no i18n library (an `I18nAdapter`). The choice fields are built on the combo (`src/main/components/shared/combo/`, internal), the menu button and the context menu on the menu (`src/main/components/shared/menu/`), the date field and the date picker on the date picker core
  (`src/main/components/shared/date-picker/`, see "The date picker").
- Its default look is the design language's: the exception to the CSS rules below.
- Pinned test tools (`package.json`):
  - `jsdom` `30.1.0`: a later one does not focus an element with a `popover` attribute (it has no Popover API to
    show it), so the menus' tests fail.
  - `typescript` `7.1.1-rc`: the first version with the compiler's API (`typescript/sync`), which the elements'
    reference reads the props' types with; the release candidate until 7.1 is released.
  - `playwright` `1.63.0`: the version whose Chromium is installed; a newer one needs `npx playwright install`.

## The file upload (decided)

- In its own folder: `src/main/components/file-upload/` (its tests `src/test/components/file-upload/`, its demo
  `src/demo/file-upload/`, its docs page `docs/file-upload.mdx`). Its spec: `src/main/components/file-upload/AGENTS.md`.
- `FileUploadElement` (`file-upload-element.ts`; `<ui-file-upload>`, registered by `picoui/all` and
  `picoui/file-upload`): a field like the others, on the component library (`faceComponent`, its props table), its
  theme (`UiTheme`) and texts (namespace `ui`, keys `fileUpload…`) its provider's, a change in place (the files and
  their uploads stay). No factory, no theme and no entry of its own.
  - Its buttons ("Browse", "Clear", "Upload all", a row's actions) are this package's (`internal-file-upload-button-<n>`,
    a row's `subtle` and square); the preview and the close button of its dialog stay native.
  - No theme keys of its own: the frame and the list from the theme's (`dividerColor`, `popupBorderRadius`,
    `accentColor` for the progress and the drop target, `hoverBackgroundColor` for a thumbnail); a done file in the
    badge's fixed `success` color; the tooltip the data table's (the text and the background colors swapped).
  - Its error is always below it, in the flow, whatever the theme's `errorPlacement`; like every field's, its
    first error (a custom error: the form is not submitted), the `error` slot's text too.
  - Its form value is the results of its uploaded files (`createHost`'s `formValue`); its render is imperative, in a
    controller's `hostUpdate` (the rows and the drop line again only when an option or the language changed).
- React and Vue: `FileUpload` of `/react` and `/vue`, their props from its class's declaration. The label and the error
  are texts, the slots `icon`, `prompt` and `limits` content. No value to set (files cannot be made from one):
  `onChange(items)`, in Vue `@change` and no `v-model`; React's `bind` gets the results of the uploaded files
  (`wrappers/file-upload.ts`, `resultsOf`).

## The date picker (decided)

- The date picker core: `createDatePicker` in `src/main/components/shared/date-picker/` (its tests
  `src/test/components/shared/date-picker/`, its texts in `locales/` with the others, namespace `ui`, keys prefixed `datePicker`), internal: no
  entry exports it, only the types `DatePickerSelectionMode` and `DatePickerCalendarSize` (the main entry, `/react`,
  `/vue`). Its own theme (`DatePickerTheme`) and i18n type; nothing of the provider, the theme or the texts of the rest of
  picoui. Its API is fixed (see its spec): `src/main/components/shared/date-picker/AGENTS.md`.
- A copy of its folder is all it takes to use it elsewhere: it imports nothing outside itself, and the rest of the
  package uses only its `index.ts`; a test checks both (`boundary.server.test.ts`).
- Its users: the date field and the date picker element. What they share: `shared/date-picker-props.ts`
  (`datePickerProps`: `selectionMode`, `minDate`, `maxDate`, `maxSheetCount`, `calendar`; `plainDate`, `sheetsWidth`) and
  `shared/picker-theme.ts` (`pickerThemeOf`: the picker's theme from the package's, also the accentuated header).
- `DatePickerElement` (`<ui-date-picker>`, registered by `picoui/all` and `picoui/date-picker`): the calendar of the
  date field, always shown. Not form-associated: in a form, the date field.
  - Every property of the core as a prop: `value` (the picker's text; the attribute the start value, not reflected;
    what does not fit the mode is left out), the shared four, `calendarSize` (`minimal` by default), `accentuateHeader`,
    `showWeekNumbers`, `highlightCurrent`, `highlightWeekends`, `disableWeekends`, `enableCenturyView`, `minuteStep`
    (1 to 60). Invalid attributes are the default, invalid properties throw.
  - `calendar` (the date field's too; an attribute, reflected): the calendar system, an id of `Intl`'s (`gregory`
    by default, `persian`, `hebrew`, `islamic-umalqura`, …; an invalid attribute is the default, an invalid
    property throws). Another one is a new core with the value: a day and a week keep their text in every calendar
    (ISO 8601), a month, a quarter and a year are the calendar's own (`1405-09`), so the app changes such a value
    with the calendar.
  - `change` (bubbling) on each change by the user; a value set by the app fires none.
  - The core rendered once into its shadow root (the part `calendar`, as wide as `maxSheetCount` sheets, at most the
    element's), its theme and texts the provider's; a prop change is the core's `update()`, a new theme or adapter
    a new core with the value and the props.
  - React: `DatePicker` (its props as properties, `value` when given, `onChange(value)`, `ref`); on the server
    nothing. Vue: `DatePicker` with `v-model`.
  - Tests: `src/test/components/date-picker/date-picker.test.ts`, `src/test/react/date-picker.test.tsx`,
    `src/test/vue/elements.test.ts`. Demo: the page "Date picker" (`src/demo/date-picker/date-picker.md`, see "Pages
    written in Markdown"; its `data.ts` has the selection modes).

## Exceptions to the conventions, and the package itself

- The default theme's values read the design language's `--ui-*` tokens, each with its value of `design-language.css`
  as the fallback (`borderColor: 'var(--ui-color-border, light-dark(#b2b8be, #696a6c))'`): one page-wide look where
  the page has the design language, the same look without it. The themes for Fluent UI and Mantine read those
  libraries' properties the same way (see "Theme"). Only in `themes/`; the stylesheets read the theme. The package defines no
  custom property.
- What npm ships (`files` in `package.json`): `dist/` and `locales/`, not the source, the demo or the tests.
  - `THIRD-PARTY-NOTICES.md` too: the licenses of the icon sets whose icons are copied into the library (Tabler
    Icons, Bootstrap Icons, the Codicons). An icon copied from another source gets its entry there in the same step,
    and only from a source whose license allows it with a notice.
  - `dist/types/`: the type declarations, a file per module of `src/main` (`tsconfig.types.json`, the last step of
    `npm run build`).
  - `dist/picoui.umd.js`: the library in one file for a plain `<script>`, the global `picoui` (`src/main/umd.ts`,
    `vite.umd.config.ts`, `npm run build:umd`): every element registered, the values of the main entry, the themes. A new value of one of these entries belongs there too (the main
    entry's are there by themselves).
    - Not the React and the Vue components: React has no UMD build itself.
    - No entry of `exports`; `unpkg` and `jsdelivr` name it, for the CDNs.
    - Tested as the built file (`src/test/umd.browser.test.ts`): `npm run test:browser` builds it first.
  - Both builds take the comments and the indentation out of the library's CSS (`scripts/compress-css.ts`, a small plugin):
    it is text in the code, which the minifier leaves as it is.
  - Each entry in `exports` has three targets, in this order: `source` (this repository's demo, or an app that sets the
    condition), `types`, `default`. A test checks them.
  - `.npmrc` has `ignore-scripts`, so packing builds nothing: `npm run build` first.

## Registered elements

- `picoui/all`: all of them under the design language's prefix: `<ui-text-field>`, `<ui-textarea-field>`,
  `<ui-email-field>`, `<ui-password-field>`, `<ui-number-field>`,
  `<ui-select-field>`, `<ui-combo-field>`, `<ui-option>`, `<ui-autocomplete-field>`, `<ui-date-field>`, `<ui-date-picker>`, `<ui-checkbox>`, `<ui-switch>`,
  `<ui-checkbox-group>`, `<ui-radio-group>`, `<ui-badge>`, `<ui-heading>`, `<ui-text>`, `<ui-stack>`, `<ui-cluster>`, `<ui-flank>`, `<ui-grid>`, `<ui-center>`, `<ui-button>`, `<ui-menu-button>`, `<ui-context-menu>`, `<ui-form-layout>`, `<ui-form-section>`, `<ui-tabs>`, `<ui-tab>`, `<ui-tab-panel>`,
  `<ui-data-table>`, `<ui-file-upload>`, `<ui-status-view>`, `<ui-login>`, `<ui-nav-tree>`, `<ui-top-bar>`, `<ui-cockpit>`, `<ui-app-frame>`, `<ui-page-header>`, `<ui-tree-view>`, `<ui-app-root>`.
- `picoui/<element>` (`text-field`, …, `tabs` (the three tab elements), `select-field` and `combo-field` (each with `<ui-option>`), `app-root`, `file-upload`): only that one, and the provider (it configures
  every field); each imports its element's module, not the main entry, so a page loads only what it uses.
- Each registers a subclass (the app may still register the class itself), and skips a tag that is taken (a second
  import, a second bundle, the app's own). `HTMLElementTagNameMap` has each tag's type.
- `sideEffects` in `package.json`: only these files (and CSS), so a bundler keeps their imports and drops the rest.

## Theme

- `UiTheme` (`api/theme.ts`): one theme for every field, CSS values (colors, radii, the popup's shadow, three text
  sizes, `fieldBorderBottomColor`: the bottom line of a field's frame, by default the `borderColor`, also an app's own, `focusRingOffset`: from a control's edge to its focus ring, `-1px`: the ring covers the border; a ring inside a control has none; a control filled in the ring's color keeps a gap of `1px` whatever the theme's offset, else the ring would not show: a primary or danger button, a checked box, radio or switch, a chosen segment). `createUiTheme(theme?)` of the entry `picoui/themes`: the default with the given keys on top.
- `createFluentTheme(theme?)` and `createMantineTheme(theme?)` (the same entry): for an app with Fluent UI 9 or Mantine 9, or one
  that likes their look. The values are the other library's custom properties, each with that library's own value as the
  fallback (no dependency on it); the given keys on top.
  - In the style of, not identical to: only what a theme's keys say. Fluent UI's fields show the focus by a `line`.
  - The font is the page's, as everywhere.
  - Fluent UI sets its properties on its `FluentProvider`, so `<ui-app-root>` belongs inside it.
  - A neutral color is a `light-dark()`: the property, and on a dark ground a value for dark (Mantine's shade `dark-N`,
    Fluent UI's fixed value, as it has no property for it). The property has only the page's side, and the top bar and the
    cockpit's navigation are dark on a light page too. So an app's own dark neutral colors of Fluent UI are given as keys.
  - Accent, text on it, danger, corners, shadow and font sizes: the property alone.
- The stylesheets' placeholders `var(--param-…)` are the theme's keys in kebab case (`--param-border-color`; a digit
  stays with its word: `--param-heading1-font-size`); an unknown one throws. One stylesheet per source and theme (`components/shared/stylesheet.ts`, `themedStyleSheet`), shared by the
  fields of that theme.
- The combo's popup theme and the date picker's theme are made from it (`popupThemeOf`, `pickerThemeOf`), one per
  theme.
- Every size in an element's stylesheet is in `em` (borders, shadows and fine marks in `px`), never `rem`, also the layout of
  the cockpit and the app frame. The base is the host's font size, the theme's `largeFontSize` (`1rem`, so an `em` is 16px),
  whatever the page's. So the theme's sizes scale a whole element, and nothing depends on the page's root (an app with
  `html { font-size: 62.5% }`; Mantine's `--mantine-scale` is in its font sizes, so no scale of our own).
  - The smaller texts have the theme's `fontSize` or `smallFontSize` themselves, on the text, not on the boxes around it, so a
    box keeps the host's `em`. The app's content (the default slot of the cockpit, the app frame, the form layout and section, the
    login and the status view) has the host's size; a slot in a bar (`end`) has the bar's text size.
  - A box that holds its text directly (an input's frame, a button, a tab, a badge, a label) has the text's size, and its
    `em` are that one's; an icon button in it has `largeFontSize` again. The same for a native `<button>` or `<input>` with
    sizes, and a heading: the browser gives them a font size of their own.
  - Not from the host: a subtle select has the text size around it; the button and the badge set theirs on their only box.
  - Only the themes' font sizes are in `rem`, so the whole follows the browser's text size.
  - Tests: no `rem` in the sources (`no-rem.server.test.ts`), and the same sizes with another root (`em-sizes.browser.test.ts`).
- The height of a field with a frame, and of a segmented radio group: 32px at a text of 14px, from a line height of `1.4`,
  `0.375em` of padding and the border, no fixed height and no `rem`: it grows with its text.
  Its text has the theme's `fontSize`, like the labels and the buttons, whatever the page's (the `font-family` is the page's);
  only a subtle select has the size of the text around it.
- How a field with a frame shows its focus is an enum of the theme too: `fieldFocusIndicator` (`FieldFocusIndicator`): `ring`
  (the default) or `line`, a line of 2px in the accent at the bottom of the frame, which grows from the middle (at once with
  reduced motion), red while the field is invalid (`shared/focus-line-styles.ts`). Not a subtle select (no frame); every other control keeps its ring.
- A choice between layouts is an enum of the theme, not a CSS value: `errorPlacement` (`ErrorPlacement`): `overlay`
  (the default: a field's message as a badge right below the field, its text and border in `dangerColor` on the
  `fieldBackgroundColor`, so no field moves; an arrow points at the field; shown only while the focus is in the field, else the invalid frame
  alone marks it, so a form that fails focuses its first invalid field; with the labels aside, right below the control, over
  its description) or
  `inline` (a text in the danger color, in the flow). In every field (`shared/field-parts.ts`); not the file upload
  (always in the flow).
  - The overlay message is a `popover="manual"` in the top layer, so no container cuts it off (a dialog's body, a
    scrolling form): `FieldMessage` shows it while the message is not empty and the focus is in the field, and takes
    the attribute away for `inline`. Placed by CSS anchor positioning at an empty element before it (`.error-anchor`,
    made by `FieldMessage`; its `anchor-name` is the shadow tree's own, no custom property); gone with a field
    scrolled out of view (`position-visibility`). Every field's parts get the theme's placement as a function
    (`new FieldParts(() => theme.errorPlacement)`; the checkbox its own `FieldMessage`).
  - Its rules are a block `@supports (--param-error-placement: overlay) { … }` in the stylesheet source: valid CSS
    for the tooling, decided by `themedStyleSheet` before the browser sees it (`@media all` or `@media not all`); no
    custom property, no `if()` or style query at run time.
- The theme of a field is its provider's (see "The provider"), the default without one.
- A switch of the look at run time also works by CSS alone: a theme's values may follow the page (`light-dark()`, the
  page's tokens), with no new theme.

## Names

- `<Field>Element` for the element's class (`TextFieldElement`, `TextareaFieldElement`, `EmailFieldElement`, `PasswordFieldElement`,
  `NumberFieldElement`, `ButtonElement`, `MenuButtonElement`,
  `SelectFieldElement`, `ComboFieldElement`, `FieldOptionElement`, `AutocompleteFieldElement`, `DateFieldElement`, `DatePickerElement`, `CheckboxElement`,
  `SwitchElement`, `CheckboxGroupElement`, `RadioGroupElement`, `HeadingElement`, `TextElement`, `StackElement`, `ClusterElement`, `FlankElement`, `GridElement`, `CenterElement`, `ContextMenuElement`, `FormLayoutElement`, `FormSectionElement`, `TabsElement`, `TabElement`, `TabPanelElement`): a plain class, no constructor arguments, no factory. The app registers
  it under a tag of its choice: `customElements.define('app-text-field', TextFieldElement)`; a second tag needs a
  subclass (`class extends TextFieldElement {}`: the browser registers a class once), as the React wrappers do.
- The i18n namespace `'ui'`; the validity's keys after the `ValidityState` flag they explain (`valueMissing`,
  `tooShort`, `tooLong`, `badInput`, `rangeUnderflow`, `rangeOverflow`, `typeMismatchEmail`; `valueMissingCheckbox`, `valueMissingSwitch` and `valueMissingOption` for the checkbox, the switch and the groups), the buttons' labels by their part (`clearValue`, `chipRemove`, `chipsMore`, `stepDown`, `stepUp`, `showPassword`).
- `AppRootElement`: the provider element (its suggested tag `<ui-app-root>`).
- The React components `<Field>` (`TextField`, `Button`, …), their props `<Field>Props`; `AppRoot`, its props
  `AppRootProps`.

## Layout

- `src/main/components/`: one folder per component, named like it in kebab-case (the tag without `ui-`), with its
  element in `<component>-element.ts`; its tests in the same folder under `src/test/components/` (a test of several
  components in `src/test/components/` itself: `check-fields.test.ts`, `choice-fields.test.ts`, `text-kinds.browser.test.ts`).
  - `text-field/`, `textarea-field/`, `email-field/`, `password-field/`, `select-field/`, `combo-field/`,
    `autocomplete-field/`, `checkbox/`, `switch/`, `checkbox-group/`, `radio-group/`, `badge/`, `button/`, `menu-button/`,
    `context-menu/`, `form-layout/`, `form-section/`, `heading/`, `text/`, `stack/`, `cluster/`, `flank/`, `grid/`, `center/`, `app-root/`: only the element.
  - `field-option/`: only the element (the select and the combo field's option as markup, see "The choice fields").
  - `number-field/`: also `styles.ts` (the text field's CSS and the step buttons), `locale-number.ts` (`parseNumber`,
    `formatNumber`, `isNumberDraft`: a number in the locale).
  - `date-field/`: also `format-date-value.ts` (the value in the locale), `styles.ts` (the field, the popover).
  - `date-picker/`: only the element (see "The date picker").
  - `tabs/`: `tabs-element.ts`, `tab-element.ts`, `tab-panel-element.ts`, `tab-channel.ts` (`syncTabs`, the owner's
    internal method a tab or panel calls on a change), `styles.ts` (the tablist, and the tabs and panels through
    `::slotted`).
  - `file-upload/`: the file upload (see "The file upload").
  - `data-table/`: the data table (see "The data table", its folders there).
  - `dialogs/`: the dialogs (see "The dialogs", its folders there).
  - `toasts/`: the toasts (see "The toasts", its files there).
  - `status-view/`: only the element (see "The status view").
  - `login/`: only the element (see "The login").
  - `nav-tree/`: `nav-tree-element.tsx`, `groups.ts` (`groupsOf`, `foldersOf`: the grouping, no DOM), `parts.tsx`
    (`iconOf`, `badgeOf`: shared with the top bar), `styles.ts` (with `BADGE_CSS`; see "The nav tree").
  - `top-bar/`: `top-bar-element.tsx`, `user.ts` (`initialsOf`, `userMenuOf`: shared with the cockpit), `styles.ts`
    (see "The top bar").
  - `cockpit/`: `cockpit-element.tsx`, `task-menu.ts` (`taskMenuOf`: a task's context menu), `styles.ts` (see
    "The cockpit").
  - `app-frame/`: `app-frame-element.tsx`, `styles.ts` (see "The app frame").
  - `page-header/`: only the element (`page-header-element.tsx`; see "The page header").
  - `tree-view/`: only the element (see "The tree view").
  - `shared/`: the code of several components, never of one, and it never imports a component's folder; public or
    internal is decided by the entries' exports (`createMenu()` of `menu/` is public), not by the folder:
    - `utils.ts` (`constant`; `react/` and `themes/` use it too).
    - `badge-styles.ts` (`badgeCss`, internal: a badge's pill and the colors of its tones; the badge's, the nav tree's
      and the top bar's).
    - `registry.ts` (`createRegistry`: this package's elements under internal tags, `internal-<name>-<n>`; the React
      components' and the data table's).
    - `app-content.ts` (`Icon`, `iconElementOf`, `contentElementOf`, `addContentRenderer`: the app's icons and content; see "Icons and content").
    - `vdom/`: a virtual DOM, internal (`h`, `render` with keyed children, `Fragment`, `renderToString`; see "The data
      table", "Rendering"); its tests in `src/test/components/shared/vdom/`.
    - `screen-styles.ts` (`SCREEN_CSS`, internal: a screen with a card, the brand, the footer and the hint; the status
      view's `screen` layout and the login).
    - `logo.ts` (`DEFAULT_LOGO_CSS`, internal: the default logo, four squares, two of them lighter, as a mask in
      the accent; `<span class="default-logo">` is the fallback of the slot `logo` in the top bar, the cockpit, the
      login and the status view; the cockpit gives it to the slot it passes on to its top bar, whose own fallback
      does not show behind an assigned slot).
    - `elements.ts` (`elementOf()`, `slotOf()`, `isFilled()`: building a static shadow DOM by hand).
    - `component.ts`: the base of the elements, in one file, internal; with `vdom/` the whole component library. The
      elements are built on it, except the data table and the provider
      (`AppRootElement`).
      - `component({ props, styles })` and `faceComponent({ … })` give the class an element extends (the second
        a form-associated one, with the form members of its internals); the classes behind them (`Component`,
        `FaceComponent`) are exported as types only: an element's declarations name them, nobody extends them.
      - The props table: per prop a plain object, `{ type, default, attr }`, always on several lines, each of the
        three on its own (never one line per prop: a wider type makes it unreadable):
        ```ts
        props: {
          label: {
            type: String,
            default: '',
            attr: { reflected: true },
          },
          items: {
            type: Array,
            default: [] as readonly MenuEntry[],
          },
        },
        ```
        - `type`: `String`, `Number`, `Boolean`, `Array`, `Object` or `Function`; it must fit the default (a `tsc`
          error else). Setting a value that is not of the type throws a `TypeError`; `null` only fits a prop
          whose default it is.
        - `default`: the value at the start, and the prop's TypeScript type (a cast for a wider one: `[] as
          readonly Item[]`, `null as Loader | null`).
        - `normalize` (optional): the value as it is stored, from what was set or the attribute says, before `check`
          (the email field's address without the spaces at its ends); called with the value and the element (a rule
          that depends on another prop: the date field's value in its mode); not asked for `null`.
        - `check` (optional): whether a value of the type is a valid one (one of a set, within a range):
          `check: (value) => value >= 1`. An invalid property throws a `RangeError`, an invalid attribute is the
          default; not asked for `null`.
        - `attr` (only a string, a number or a boolean has one; left out: a property only): `{}` for an attribute
          named by the key in kebab-case, `name` for another one, `reflected: true` to write the property back.
        - The property is the store: the attribute sets it (removed, or a text that is no number: the default; an
          attribute never throws), and a reflected one is written back (`false`, `null` and a number that is not
          finite remove it). A default is not reflected. A property set before the element was defined is taken
          over.
      - A form-associated element's state (its props `value`, `values`, `checked`, where it has them) behaves
        like a native control's: the attribute is the start value (so `attr: {}`, not reflected), which sets the
        property until the user or a script set it; a form's reset goes back to it (no attribute: the default) and
        lets the attribute count again. The base does it (`formResetCallback`): an element writes no reset, one
        with more to reset overrides it and calls `super`. `host.formDisabled`: a disabled fieldset around the
        element, kept by the base; a change renders.
      - A form-associated element's form value and validity: the base keeps its internals up to date, at every
        change (not at the batched render), and before its validity members are read. The form value is its state
        props': `checked` submits `value` (else `on`) while checked, `values` an entry each under `name`, `value`
        itself (`''` for `null`). The validity is the element's: `createHost(this, render, validate)`, `validate`
        giving its first error (`FormValidity`: the flags and the message; `undefined`: valid). An element whose value
        is none of its props gives it as `createHost`'s fourth argument, `formValue` (the file upload's results).
      - What a class says about itself is data in its config, never a comment (a JSDoc tag): per prop a
        `description`, a further line of its object; for the class its `description`, and `slots` and `parts`, each
        a map of the name to its description (the default slot's name is `''`). A new prop, slot, part or event is
        declared there in the same step.
      - The React props: a prop that sets the element's property of the same name has no TSDoc of its own (the API
        reference takes the element's description); only a React-only prop has one (`onChange`, `bind`, `children`).
        An element moved onto the component library gets its descriptions, and its React component's React-only
        props their TSDoc, in the same step.
        ```ts
        slots: {
          '': 'The content.',
          actions: 'Buttons at the end of the header.',
        },
        ```
      - The events table (`events`): per event the element fires itself a plain object, like a prop's on several
        lines: its `type`, the event's class with a detail's type as its type argument (`Event`,
        `CustomEvent<PanelToggleDetail>`: a value, no cast), and its `description`.
        ```ts
        events: {
          toggle: {
            type: CustomEvent<PanelToggleDetail>,
            description: 'Fired when the user opens or closes it.',
          },
        },
        ```
        - The element's `addEventListener` and `removeEventListener` are typed by it (`EventListeners`): a listener
          of `toggle` gets the `CustomEvent<PanelToggleDetail>`. A declared event of a name the DOM has too
          (`toggle`, `change`) has the declared type.
        - The element still dispatches its events itself; the table does not fire them.
      - `declarationOf(Class)`: all of it as one object (`ComponentDeclaration`: the props with the word of their
        type, their default, attribute and description; the slots, the parts, the events; whether it is
        form-associated), also for a subclass (the class registered under a tag); `undefined` for a class that is no
        component. The elements' reference is written from it (`npm run elements`, see "Stack").
      - `observedAttributes` of the config: attributes of the host that are no props, whose change renders (the
        ARIA attributes the button hands on to its inner button, read in its render; the choice fields' and the
        tabs' `value`, the start value of an accessor).
      - `accessors` of the config: what a class declares beside its props, for its reference only: a getter (and
        setter) of its own that cannot be a prop (TypeScript forbids an accessor over a prop): a value derived from
        the props (the choice fields' `value` over `values`, `selectedOptions`; a tab's `selected`), or one that
        reads its children (an option's `label`). Per accessor `{ type, nullable?, attribute?, description }`
        (`AccessorDefinition`); in `declarationOf` among the props, without a default, not reflected.
      - `delegatesFocus` of the config: the shadow root's (the fields, the menu button).
      - `styles`: a `ThemedStyles`, from `css` or from a source made of several (`themedStyles(source)` of
        `stylesheet.ts`).
      - `css`: a tagged template of a stylesheet source (`ThemedStyles`), another one's source put in by `${…}`;
        the class's `styles` are adopted into the shadow root with the provider's theme, again when it changes.
      - `createHost(this, render)`: the element's host (`ComponentHost`: Lit's `ReactiveControllerHost`, and
        `element`, `theme`, `i18n`; a form-associated element's `FaceHost` also its `internals`), kept as its
        `#host`, for its reactive controllers (`ReactiveController`, Lit's interface) and its render (JSX, into the
        shadow root). Renders are batched: all changes of a tick (a prop, the provider's, a `requestUpdate()`) give
        one, in a microtask; `updateComplete` resolves after it. Reading the element's `shadowRoot` runs a
        pending render first (like reading `offsetWidth` applies a pending layout), so who looks inside the element
        sees what its props say: a test awaits nothing. An error of a render or of a controller's hook is
        reported like one nobody caught (`reportError()`), not thrown at who asked for the update or read the
        shadow root; the element keeps what it showed and renders again with its next change.
      - Its tests: `src/test/components/shared/component.test.tsx`, and `component.browser.test.tsx` (the
        stylesheet in the shadow root and a real form: jsdom has neither).
    - `texts.ts` (the localizer), `stylesheet.ts` (`themedStyleSheet`), `ui-context.ts` (the context
      protocol: `requestUiConfig`, the internal key), `ui-config.ts`
      (`UiConfigLink`: an element's adapter and theme, from the provider, and their changes).
    - `field-parts.ts`: what every field has (the label, the description, the message: `FieldParts`; the
      user-invalid rule: `UserInvalid`; the focus on the first invalid field of a submit: `takeFocus`; their CSS).
    - `text-field-controller.ts` (what the four fields of text share, by their kind: `text`, `email`, `password`,
      `textarea`; no base class): `textFieldProps`, `textFieldParts` and `textFieldEvents`, which each kind's
      `faceComponent()` spreads and adds its own to (the text field `clearable`, the slot `start` and the part
      `frame`; the textarea `rows` and `maxRows`; the email field its `value` with `normalize`), and
      `TextFieldController`, a reactive controller each kind keeps as its `#field` (the shadow DOM, the typing, the
      validity, the user-invalid rule, the form layout's labels; its render imperative, in `hostUpdate`); the members
      that are no props call it. `text-field-styles.ts` (`textFieldStyles`) (with the textarea, and what sits at the input's end: the password's
      button, the email's envelope).
    - `field-props.ts` (`fieldProps`: the props every field has, `name`, `label`, `description`, `required`,
      `disabled`, `error`; `placeholderProp`, `readOnlyProp`).
    - `choice-field-controller.ts` (what the three choice fields share; no base class): `choiceFieldProps`,
      `choiceFieldParts`, `choiceFieldEvents`, `choiceFieldAccessors`, and `ChoiceFieldController`, a reactive
      controller each keeps (the combo, the chips, the values the app or the user set, the validity; the popup made
      anew with the provider's theme or adapter); `ListOptions` (the select and the combo field's `options`, from
      the property or their option elements), `option-channel.ts` (what a field and
      its option elements say to each other), `choice-field-styles.ts` (the frame, the chips, the combo's popup
      theme).
    - `checkbox-controller.ts` (the checkbox's and the switch's props, parts, events and `CheckboxController`, by its
      kind), `option-group-controller.ts` (the two groups' and `OptionGroupController`),
      `check-field-styles.ts` (the design language's `.ui-checkbox` and `.ui-radio`, the switch, the options).
    - `button-styles.ts` (the button: `buttonStyles`, a `css` source; and the menu button's chevron), `attributes.ts` (enum attributes),
      `menu-theme.ts` (the popup menu's theme from the package's theme: the menu button's and the context menu's),
      `form-layout-channel.ts` (the form layout's placement of the labels, which its fields show as custom states).
    - `date-picker/`: the date picker core, internal (see "The date picker"); `date-picker-props.ts`,
      `picker-theme.ts`: what the date field and the date picker element share.
    - `layout.ts` (the layout elements' `gapProp`, `alignProp`, their CSS, `cssLength`, `LengthStyle`).
    - `combo/`: the combo, internal (no entry exports it; its tests in `src/test/components/shared/combo/`): `create-combo.ts`
      (`createCombo`: the state, the keys, loading, picking, the popup), `combo-popup.ts` (`comboPopup`, the ready popup),
      `options.ts` (the order by group, the highlight's steps, the type-ahead's match; no DOM), `placement.ts` (the popup's
      placement, adopting a stylesheet), `popup-styles.ts`, `combo-theme.ts` (`createComboTheme`), `types.ts`.
    - `menu/`: the menu: `create-menu.ts` (`createMenu`, public: the state, the trigger, the keys, submenus, the
      point, the popup; its types in `api/menu.ts`), `create-popup-menu.ts` (`createPopupMenu`, internal: the menu
      button's popup menu), `items.ts` (the highlight's steps, the type-ahead's match; no DOM), `placement.ts`,
      `popup-styles.ts`, `default-theme.ts` (`createMenuTheme`, internal), `types.ts` (the popup menu's, internal); its tests in
      `src/test/components/shared/menu/`.
- `src/main/ui/`: `index.ts` (the entry `picoui/all`), one file per element (`text-field.ts`, …: the entry
  `picoui/text-field`, …), `define.ts` (`defineUiElement`).
- `src/main/themes/`: `index.ts` (the entry `picoui/themes`), `default.ts` (`createUiTheme`, the internal
  `DEFAULT_THEME`), `fluent.ts`, `mantine.ts`, `theme-with.ts` (a theme with an app's keys on top).
- `src/main/texts/en.ts`: the English texts (the master); the MF2 messages in `locales/en.json` and `de.json`.
- `src/main/api/`: `tree-view.ts` (`TreeViewNode`, `TreeViewSelectDetail`), `nav-tree.ts` (`NavTreeItem`, `NavTreeFolder`, `NavTreeGroup`, `NavTreeBadge`, `NavTreeBadgeTone`,
  `NavTreeGroupDisplay`, `NavTreeDensity`, `NavTreeNavigateDetail`), `app-frame.ts` (`AppFrameLink`, `AppFrameFolder`,
  `AppFrameModule`, `AppFrameCrumb`, `AppFrameStep`, `AppFrameNavigateDetail`), `top-bar.ts` (`TopBarAction`, `TopBarUser`), `cockpit.ts` (`CockpitNav`, `CockpitCloseDetail`), `menu.ts` (`Menu`, `MenuConfig`, `MenuSettings`, `MenuState`, `MenuHandle`, `MenuPlacement`,
  `MenuEntry`, `MenuItem`, `MenuSection`, `SubmenuItem`), `base.ts` (`ButtonType`, `ButtonVariant`, `ButtonSize`,
  `FieldOption`, `FieldOptionLoader`, `FormLayoutLabels`, `OptionsOrientation`, `RadioGroupAppearance`, `SelectFieldVariant`, `TabsOrientation`, `TabsAlign`),
  `i18n.ts` (`I18nAdapter`, `TextParams`: the master of the copy in the date picker), `file-upload.ts` (`FileItem`, `FileStatus`,
  `FileRejection`, `UploadFunction`, `UploadParams`, `FileUploadDensity`, `FileUploadDropzonePosition`), `texts.ts`, `theme.ts` (`UiTheme`).
- `src/main/react/`: the React add-on, in one piece (removable as a whole): `app-root.tsx` (`AppRoot`),
  `fields.ts` (every field), `create-field.ts` (`createField`: what they share), `button.tsx`, `menu-button.tsx`, `context-menu.tsx`, `form-layout.tsx`, `form-section.tsx`, `tabs.tsx`,
  `app-frame.tsx`, `page-header.tsx`, `tree-view.tsx`, `status-view.tsx`, `login.tsx`, `nav-tree.tsx`, `top-bar.tsx`,
  `cockpit.tsx`,
  `data-table.tsx` (`DataTable`, `useDataTableController`), `use-form-validation.ts` (`useFormValidation`), `bind.ts` (`withBinding`: a binding's props beneath the given
  ones), `use-ui-element.ts` (`useUiElement`: what every component of an element does), `host-props.ts` (`useHostProps`: the
  props of every HTML element), `assign-ref.ts`, `overlays.ts`
  (`useDialogs`, `useToasts`), `api/` (its API types, a file per topic: `elements.ts`, `data-table.ts`, …).
- `src/main/vue/`: the Vue add-on, in one piece like React's (see "Vue"): `create-component.ts` (`createComponent`,
  `createField`), `fields.ts`, `elements.ts` (the other elements), `data-table.ts`, `overlays.ts` (`useDialogs`,
  `useToasts`, `DialogForm`), `app-root.ts`, `content.ts` (`RenderContent`: the app's content at a place of an
  element), `plain.ts` (`plain`: a prop's value without Vue's proxies), `api/`.
- `src/main/wrappers/`: what the React and the Vue add-on share, internal, without any framework in it; `C` is what the
  framework renders:
  - `prop-sync.ts` (`createPropSync`: an element's properties set from a component's props, by what its class declares).
  - `overlays.ts` (`createOverlays`: the dialogs' and toasts' controllers with content `C`, and the link of a
    `DialogForm`), `content-portals.ts` (the content of their places, which the framework renders).
  - `place-portals.ts` (`createPlacePortals`, `createPlaceRenderer`: a framework's icons and content in their places; see "Icons and content").
  - `file-upload.ts` (`resultsOf`: the results of the uploaded files, a binding's value).
  - `form-validation.ts` (`createFormStore`: a form's state on a schema, see "The form validation").
  - `table-options.ts` (the options of `useDataTableController()` as the element's controller takes them),
    `table-sync.ts` (`syncTableProps`).
  - `api/`: the types with content `C` (`DialogsControllerOf<C>`, `TableColumnOf<C, Row>`, …); each add-on's `api/`
    names them with its own content.

## The provider (decided)

- The only way to give the fields an adapter and a theme: no class config, no page-wide default. Without a provider,
  English texts and the default theme.
- An element outside every provider asks the page's provider (the first in the document that is in no other and is
  shown; the dialogs' and toasts' default place): content in a portal of the app's framework (appended to `body`)
  has the app's look and language. So an app with one provider is one look, wherever its elements are; with nested
  providers, such an element has the page's, not the nearest one's in the framework's tree. A provider outside
  every other is a root: it takes nothing from the page's.
- `AppRootElement` (registered by the app; `display: contents`, its content in a slot): `i18n: I18nAdapter |
  null` and `theme: UiTheme | null`, properties only. `null` (the default): the outer provider's, else none. The theme is compared by its values (a new object with the
  same values changes nothing), the adapter by its identity (a language switch is its `onChange`).
- Every field and the button ask the nearest provider when connected (the Web Components Community Group's context
  protocol: a `context-request` event, bubbling and composed, so it crosses shadow roots; the key internal), and
  follow its changes; on disconnect they end it, so a moved field takes the provider it lands in. No public
  `i18n` or `theme` on the fields: only the provider sets them.
- A provider defined or connected after its fields announces itself (`context-provider`): the fields without one ask
  again. A provider is itself a consumer of the outer one.
- A change applies in place (no new element): the stylesheet, the texts; the choice fields' popup made anew, the date
  field's picker made anew (it takes its theme and adapter only when made) with its value and properties.

## The error of the app's form (decided)

- Every field element (not the button) has `error: string` (the attribute `error`, `''` for none): the message of the
  app's form (its schema's, the server's), shown at once, not after the user-invalid rule (`FieldValidity.shown`),
  marked invalid too. It is the field's first error, a custom error (an invalid form is not submitted), before the
  one of `setCustomValidity()`, until the app sets `''`. A disabled or read-only field is not validated, so shows it
  not either.
- In a form with `novalidate` the app validates: a field's own checks (`required`, the limits, the email's format,
  `setCustomValidity()`) still make it invalid (`:invalid`, `checkValidity()`), but are neither marked nor shown; only
  `error` is (its `required` keeps the mark `*`). Except a bad input (the number field's text that is no number): no
  schema knows of it, so it shows as without `novalidate`. Tested in the browser (`field/error.browser.test.ts`: jsdom
  has no form association).
- No schema library in the package (it is for any stack): a React field takes a binding to a form engine's field (see
  React), from the app's engine or from `useFormValidation` (see "The form validation"), on any schema of Standard
  Schema.

## The text field (decided)

- Every field's host is a block (`display: flex`, a column): it fills its container's width, like a form's rows; a
  narrower one gets its width from its container (a grid's track, a flex item's size). A checkbox's, a switch's and
  an option's label is only as wide as its box and text: a click beside it changes nothing. (The subtle select field
  stays inline, as wide as its value.)
- Shadow DOM (`delegatesFocus`): a label (`label`, with a `*` when `required`), a description (`description`, between
  the label and the input), the input, the message. Each a part: `label`, `description`, `input`, `error`; the required mark in the label too (`required-mark`). An empty
  label or description is not rendered.
- Properties and attributes like an `<input>`: `value` (the property; the attribute `value` is `defaultValue`, the value
  until the user or the property changes it, and after a reset), `name`, `placeholder`, `autocomplete`, `required`,
  `disabled`, `readOnly` (`readonly`), `minLength` (`0`: none), `maxLength` (`Infinity`: none; the user cannot type
  more); a negative limit throws a `RangeError`. `form`, `labels`, `validity`, `validationMessage`, `willValidate`,
  `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `setSelectionRange(start, end)` (e.g. a file's name
  without its extension; the demo's "Selecting the text").
- `autocomplete`: `off` by default in all four fields of text (also the email and the password field), and for an
  empty attribute: business forms do not want the browser's old entries. Suggestions only with a value the app gives
  (`on`, `name`, `email`, `current-password`, `new-password`, …); a login form gives `current-password`, or a
  password manager may not offer its password.
- Form-associated: the value is submitted under `name`; a form's reset restores `defaultValue` and forgets the
  message; a disabled fieldset disables it; Enter submits the form (`requestSubmit()`).
- Validity: the app's error (`setCustomValidity`) first, then `valueMissing`, `tooShort` (only a value that is not
  empty), `tooLong`; computed by the field (not the inner input's), so also for a value set by script. A disabled or
  read-only field is not validated.
- The message shows like the browser's `:user-invalid`: nothing while untouched; a change that makes the field invalid
  marks it at once (`aria-invalid`, the danger border); the message shows on blur after a change, or on a submit
  (the `invalid` event), then follows the value. `checkValidity()` shows nothing.
- The browser's bubble is suppressed (`invalid` canceled): the field shows its message itself; the first invalid field
  of a submit takes the focus.
- The text field (not the email, password or textarea field): the input in a frame (the part `frame`, with the
  border, the focus ring and the invalid border; the input inside it without its own), the slot `start` before the
  input (e.g. a select of how a search matches, a currency; as high as the frame, its content centered) and, with
  `clearable` (a boolean attribute), a clear button (×, `clearValue`) at its end while it has a value, not while it is
  required, disabled or read-only. The button empties it like the user (`input` and `change`, the user-invalid rule),
  out of the Tab order, a press keeps the focus in the input.
- Events: `input` (the input's, composed), `change` (fired by the field: the input's does not leave the shadow root).
- Its texts follow the adapter's `onChange` while connected.

## The textarea, the email and the password field (decided)

- `TextareaFieldElement`: the text field (its properties, validity, messages, form) with a `<textarea>`. It always
  grows with its text (no switch): `rows` (`2` by default) the least lines, `maxRows` (`max-rows`, `Infinity`: none)
  the most, then it scrolls (`data-scrolls`); a whole number of at least 1, else a `RangeError` (an invalid attribute
  is the default). The height by script (`field-sizing: content` is not in every browser), measured on every change
  and when its width changes (a `ResizeObserver`); no resize handle. Enter starts a new line: no submit.
- `PasswordFieldElement`: the text field with a password input and a button at its end that shows the password
  (`aria-pressed`, one label `showPassword`: "Show password"; out of the Tab order, a press keeps the focus in the
  input; off while disabled). Hidden again on a form's reset.
- `EmailFieldElement`: the text field with an `<input type="email">` (a phone's keyboard for addresses) and an
  envelope at its end (decorative, inside its frame). Its value has no spaces at its ends (dropped, also from a value
  set by the app: the browser's email input drops them too). An address that is none is `typeMismatch`
  (`typeMismatchEmail`: "Please enter an email address."), after `valueMissing`, before `tooShort` and `tooLong`; the
  rule is the HTML standard's (the browser's own; `admin@localhost` is valid), checked by the field, so also in jsdom
  and for a value set by script. An empty field is no mismatch. One address: no `multiple`.
- An element each, not a `type` of the text field: each kind has what it needs (the button, the envelope, the
  growing), and finds by its name.

## The switch (decided)

- `SwitchElement`: the checkbox (its properties, validity, messages, form) drawn as a track with a thumb, the thumb
  at the end and the track in the accent when on; a native checkbox input with `role="switch"`. `required`: it must be
  on (`valueMissingSwitch`: "Please turn this on."). Its message indented to the label (the track is wider than a
  box). The thumb moves without a transition under reduced motion.

## The number field (decided)

- A text input, not `<input type="number">`: the number is read and shown in the adapter's locale (`1,234.5`, German
  `1.234,5`), never the browser's language. `inputmode="decimal"` while `min` is at least 0 (a phone's keypad has no
  minus), else `text`; `autocomplete="off"`; not the browser's spin buttons.
- Typing (`isNumberDraft`): only what may become a number gets in: the locale's digits or `0`-`9`, its decimal
  separator (once) and its group separator (before it, and its stand-ins), a minus (`-`, `−`) only at the start and
  only where `min` is below 0 (or the text has one: a value set so); never `+`. Checked before an insertion
  (`beforeinput`: typed, pasted, a correction), which is canceled as a whole (a paste of `12 €` gets nothing in); a
  drop and a composition when they are done (put back to the last text). Where the groups are is not checked (German
  `1.5` may still become `1.500`): that stays `badInput`.
- Reading (`parseNumber`): the locale's digits or `0`-`9`, its decimal separator, its group separator only between
  groups of three digits (German `1.5` is no number, not 15), a plain space for a space separator (French) and `'` for
  Swiss German's `’`, a leading `-`, `+` or `−`. Shown (`formatNumber`): grouped, with all fraction digits (no
  rounding).
- While the user types, the input keeps their text (a draft); on `change` (leaving the field, Enter) a text that is a
  number is shown in the locale's form; one that is not stays as typed. A change of the language shows the value in
  the new locale (not a draft).
- `value: number | null` (`null`: empty, or a text that is no number; a value that is not finite throws), the attribute
  `value` is `defaultValue` (a plain number, `1234.5`); the form gets the plain number (`String(value)`, `''` for none).
- `min` (`-Infinity`: none), `max` (`Infinity`: none), attributes as plain numbers; `step: number | null` (`null`,
  no attribute, by default; zero or negative throws, an invalid attribute is none): what the step buttons, ArrowUp and
  ArrowDown add or take away (rounded to the step's decimals; within `min` and `max`; from 0, or the minimum when it
  is above 0), never a rule for the value: no `stepMismatch` (a default step would make every decimal invalid, like
  the browser's `step` of 1). Without a step the arrows step by 1. A step fires `input` and `change`; at a limit,
  nothing.
- The step buttons, only with a step: `−` and `+` at the input's end (inside its frame, `.steps`), each off at its
  limit and both while the field is disabled or read-only; out of the Tab order, a press keeps the focus where it is;
  held, the step repeats (after 400 ms, then every 60 ms); a click without a pointer (a screen reader's) steps once.
  Labeled by `stepDown` and `stepUp` ("Decrease", "Increase"). Its own stylesheet (`number-field/styles.ts`: the text
  field's and the buttons).
- Validity, in this order: the custom one, `badInput` (a text that is no number), `valueMissing`, `rangeUnderflow`,
  `rangeOverflow` (their limits formatted by the translation, raw numbers as params). Otherwise like the text field
  (`readOnly`, `placeholder`, Enter submits, the user-invalid rule, the reset, a disabled fieldset).

## The button (decided)

- After the design language's `.ui-button`: a native `<button type="button">` in the shadow root (`delegatesFocus`, the
  part `button`) around the element's content (the default slot: text, icons).
- `type`: `submit` (the default, like a `<button>`), `reset`, `button`; `variant`: `secondary` (the default),
  `primary`, `danger`, `subtle`, `link`; `size`: `small`, `medium` (the default), `large` (only the text size, the
  padding in `em` follows it). As high as a field of the same text size (32px at 14px), also with only an icon. A missing or invalid attribute is the default; an invalid property throws a
  `RangeError`. `disabled`; `form`, `labels`.
- `link`: a text in the accent without padding, background or border, never underlined; under the pointer its
  letters get a stroke (bolder, the same width), pressed a darker accent.
- No adapter in its config: it has no texts; a provider gives it only the theme. Its React component registers one class (`internal-button-<n>`).
- Form-associated: `submit` calls the form's `requestSubmit()` (so the form's fields are validated), `reset` its
  `reset()`; after the click's whole dispatch (a task), so a listener anywhere on the way (also React's on its root)
  cancels it with `preventDefault()`, like a `<button>`'s activation.
- The form's `submit` event has no `submitter`, and the button sends no `name` and `value`: the browser takes only its
  own buttons as submitters.
- Disabled (also by a disabled fieldset): no `click` at all (stopped before the app's listeners: a click on its
  slotted content is not stopped by the inner button's `disabled`).
- The host's `aria-label`, `aria-description`, `aria-pressed`, `aria-expanded`, `aria-current`,
  `aria-keyshortcuts` and `aria-disabled` go to the inner button (the one assistive tech meets), and follow their
  changes: an icon-only button is named by `aria-label`.
- `aria-disabled="true"`: only the look of a disabled button; it keeps the focus and its click (a dialog's Confirm
  of an invalid form: the click shows what is missing).

## The badge (decided)

- `BadgeElement` (`<ui-badge>`): a short text in a pill, e.g. a record's status. Its content is the default slot (a
  text, icons).
- `tone` (an attribute, reflected): `neutral` (the default: gray, the theme's active background), `info` (the accent),
  `success`, `warning` (fixed, the design language's status colors), `danger` (the danger color). An invalid attribute
  is the default, an invalid property throws a `RangeError`.
- Only a display: no click, no remove button, no role. The text says what the tone means, not the color alone.
- The pill and the tones are the nav tree's badges' too (`shared/badge-styles.ts`), whose `neutral` is muted text
  without a pill. The choice fields' chips (removable values) are something else.
- The part `badge`. The look from the package's theme, no keys of its own; no texts.
- React: `Badge` (`tone`, `children`, `ref`); on the server nothing.
- Tests: `src/test/components/badge/badge.test.ts`, `src/test/react/badge.test.tsx`. Demo: the page "Badge" in "Data"
  (`src/demo/badge/badge.md`, see "Pages written in Markdown"), and in the page header's.

## The heading and the text (decided)

- `HeadingElement` (`<ui-heading>`): a heading of the page's outline. `level` (1 to 6, `2` by default, reflected): its
  level for assistive tech (`role="heading"` and `aria-level` of its internals: no `<h1>` in a shadow root, no
  attributes on the host) and its size, the theme's `heading1FontSize` … `heading6FontSize`, in its
  `headingFontWeight`, line height `1.3`. Its text in the default slot. No `size` apart from the level until a page needs
  one.
- `TextElement` (`<ui-text>`): a text, a block like a paragraph. `size` (`TextSize`: `small`, `medium` the default,
  `large`; reflected): the theme's `smallFontSize`, `fontSize`, `largeFontSize`, line height `1.5`. Its content in the
  default slot (links, emphasis). No tone, no line clamp until a page needs them.
- Both: the theme's `textColor`, `margin: 0`; invalid attributes are the default, invalid properties throw; no texts.
- The theme's heading keys: the design language's tokens (`--ui-font-size-heading-1` … `-6`,
  `--ui-font-weight-heading`), Mantine's `--mantine-h1-font-size` … and `--mantine-heading-font-weight`, Fluent UI's
  font sizes (`--fontSizeHero800` to `--fontSizeBase300`) and `--fontWeightSemibold`.
- React and Vue: `Heading` (`level`) and `Text` (`size`), their content as children; React's on the server only their
  content.
- Tests: `src/test/components/heading/` (the role in jsdom, the sizes in the browser), `src/test/components/text/`,
  `src/test/react/typography.test.tsx`, `src/test/vue/elements.test.ts`. Demo: the page "Typography"
  (`src/demo/typography/typography.md`, in the group "Layout").

## The layout elements (decided)

- Five elements that place their children (the default slot; slotted children are the host's flex or grid items), with
  no breakpoints: each follows its own width.
  - `StackElement` (`<ui-stack>`): one below the other; `align` `stretch` by default.
  - `ClusterElement` (`<ui-cluster>`): side by side in a row that wraps; `align` `center` by default, `justify`
    (`LayoutJustify`: `start`, `center`, `end`, `space-between`).
  - `FlankElement` (`<ui-flank>`): two children, the flank (`side`: `start` the first, `end` the last) as wide as
    `flankWidth` (`''`: its content's), the other growing into the rest (`flex-grow: 999`, the flank `1`: a thousandth
    of the room left, so it fills its line once stacked); stacked once the other would be narrower than
    `contentMinWidth` (`50%`). `align` `start` by default.
  - `GridElement` (`<ui-grid>`): columns of equal width, as many as fit (`auto-fill`), each at least `minColumnWidth`
    (`15em`); narrower than one, one column as wide as the element.
  - `CenterElement` (`<ui-center>`): its content at most `maxWidth` (`60em`) wide, centered (`margin-inline: auto`), a
    `gutter` on both sides (`none` by default).
- The gap (`LayoutGap`): `none`, `small` (0.5em), `medium` (1em, the default), `large` (2em); a step of the scale, never a
  free value. `align` (`LayoutAlign`): `start`, `center`, `end`, `stretch`, `baseline`. All reflected.
- No font size of their own (the exception to "every host has `largeFontSize`"): they leave their content's text
  alone, so their `em` are the text's around them.
- A width (`flankWidth`, `contentMinWidth`, `minColumnWidth`, `maxWidth`) is a CSS length (`cssLength`: no braces or
  semicolons, and `CSS.supports('width', …)`; else a `RangeError`, an invalid attribute is the default). It goes into
  a `<style>` in the shadow root (`LengthStyle`), written again only when it changes: no custom property, nothing on
  the app's children.
- No theme keys, no texts. React and Vue: `Stack`, `Cluster`, `Flank`, `Grid`, `Center`, their props as properties,
  their children in the slot; React's on the server only their children.
- Not in it: a 12-column grid, a splitter, an aspect ratio, a switcher, a reel (until a page needs one).
- Tests: `src/test/components/layout/` (the props and the rules in jsdom, the layout in the browser),
  `src/test/react/layout.test.tsx`, `src/test/vue/elements.test.ts`. Demo: the page "Layout" (`src/demo/layout/layout.md`)
  in the group "Layout", with "Typography".

## The menu button (decided)

- `MenuButtonElement`: the button's look (`variant`, `size`, `disabled`, its content in the slot) with a chevron at
  its end (turned while open), and a menu: the popup menu (`createPopupMenu()`, in its shadow root). No form
  association and no `type`: it only opens the menu.
- `items: readonly MenuEntry[]` (actions with their `onSelect`, icons, shortcuts, checkbox and radio
  items, sections, submenus, `danger`, `disabled`; their state is the app's, new items for a change, also while open),
  `placement` (`MenuPlacement`, `bottom-start` by default; an invalid attribute is the default, an invalid property
  throws). What a choice does is the item's `onSelect`: no event of the element. Both entries export
  the types (`MenuEntry`, `MenuItem`, `MenuSection`, `SubmenuItem`, `MenuPlacement`).
- The keys, the focus and the ARIA are the menu's (`aria-haspopup`, `aria-expanded`; a click, Enter, Space or ↓
  open it, ↑ at its last item; Escape back to the button).
- Its theme from the provider: the popup menu's theme made from the package's theme (`menuThemeOf`, one per theme), the
  provider's adapter for the menu's one text (`menuBackTo`). A change makes the menu anew (it takes both only
  when made), also a change of the language (the popup menu does not follow the adapter itself).
- Disabled: no click (also not one on its content), an open menu closes. Disconnected: the menu closes.
- `chevronless` (an attribute): no chevron, for an icon-only menu button (⋯), which the host's `aria-label` names (it
  goes to the inner button).
- Parts: `button`; `chevron` (a host hides it, e.g. for an icon-only button in a narrow layout); `menu` (every popup of its menu) and `submenu` (a child's popup, also a `menu`; the popup menu
  sets both, so the context menu has them too): a host gives the popups a look of its own, e.g. the top bar's.

## The context menu (decided)

- `ContextMenuElement`: the context menu of its content, the area it wraps (`display: contents`: it adds no box).
  `items: readonly MenuEntry[]` (the menu button's entries), `disabled`. The popup menu of the menu button
  (`createPopupMenu()` in its shadow root, its theme and its one text from the provider, made anew on a change).
- A right click inside opens it at the pointer; the ContextMenu key (a `contextmenu` without a pointer) and Shift+F10
  at the focused element's top start corner (8px inside), at its first item. The browser's own menu is suppressed;
  it shows without items, while disabled, and the element does nothing for a `contextmenu` canceled already (an
  inner context menu's: the innermost wins). Disabled or disconnected, an open menu closes.
- Entries per clicked element: no API of its own; the app's `contextmenu` listener on that element runs first and
  sets `items`. A long press on Android fires `contextmenu`; iOS does not.
- React: `ContextMenu` (`items`, `disabled`, `children`, `ref`); on the server only its children.

## The tabs (decided)

- Three elements: `TabsElement` (the owner), `TabElement` and `TabPanelElement`, its direct children, paired by
  their `value` (any order; a panel sets its slot `panel` itself). The tab and the panel have no shadow root: the
  tab is the element itself (`role="tab"`, its content the label), styled by the owner through `::slotted` (one
  theme, the owner's, from the provider), so the ids that link them (`aria-controls`, `aria-labelledby`; made where
  missing) are in one tree.
- `value`: the selected tab's; the attribute's while it names a tab, else the first enabled tab's (the attribute
  stays: a tab added or upgraded later is still found). `orientation` (`TabsOrientation`): `horizontal` (the
  default) a row above the panel with a divider below, `vertical` a column beside it with the divider at its end.
  `tabAlign` (`tab-align`, `TabsAlign`, `null` by default: `start` for a row, `end` for a column, next to the panel):
  a row at its start or end, a column's labels at theirs. `label`: the tablist's accessible name. Invalid attributes
  are the default, invalid properties throw. A tab's `disabled` (`aria-disabled`) and its `selected` (read only).
- The ARIA tabs pattern: one tab stop (the selected tab, else the first enabled one); the arrow keys of the
  orientation (left and right swapped right-to-left) move and choose at once (automatic activation), around the
  ends, past disabled tabs; Home and End. Only on the owner's own tabs: a nested tabs' or a field's keys in a panel
  stay theirs. A click chooses. `change` (bubbling, composed) only for the user's choice.
- Only the selected tab's panel shows (`hidden` on the others, which stay in the DOM: their content keeps its state);
  a panel is in the Tab order (`tabindex="0"`).
- The look, after the design language's `.ui-tabs`: muted labels, the selected one in the text color with a line
  in the accent on the divider's side and a stronger label (a text shadow, not a bolder font: the tab keeps its
  width); a vertical selected tab also on `highlightBackgroundColor`. No new theme keys.
- React: `Tabs` (`value` when given, `orientation`, `tabAlign`, `label`, `onChange(value)`, `ref`), `Tab` (`value`,
  `disabled`, its label as children) and `TabPanel` (`value`, children); each registers its own internal tag.

## The form layout (decided)

- `FormLayoutElement` (`<ui-form-layout>`): a grid of its direct children, one below the other. `labels`
  (`FormLayoutLabels`, reflected): `above` (the default) the labels above their fields; `aside` beside them, in a
  column of their own as wide as the longest label (each field a subgrid of the layout's two columns: no fixed label
  width), aligned to its end, next to the fields; `aside-start` aligned to its start. One property, so no setting does
  nothing (an alignment with the labels above). An invalid attribute is `above`, an invalid property throws.
- Narrower than 17.5em (of its own, a `ResizeObserver`), the labels go above their fields.
- Aside, a field's label is on the control's baseline (in the label column, also when empty), its description and
  message below the control; a checkbox or switch keeps its label after its box, in the fields' column; a group's
  label goes in the label column; any other child spans both columns.
- Only direct children are laid out, and the children of its sections (a `<fieldset>`, a form section), as deep as
  they nest. A `<fieldset>` that is a direct child has no box (`display: contents`: a grid's columns do not reach through a fieldset), its legend the
  app's to place (e.g. across both columns), and a `display` of the app's on it wins (a page's styles beat
  `::slotted`); a field in a `<div>` keeps its label above. The layout tells its
  children (an internal method), and a field connected later asks its parents (through its sections). The fields show it as custom states
  (`labels-aside`, `labels-start`, `aside-control`), which their stylesheets follow: no attribute on the field.
- No several columns, `colspan`, rows or responsive steps until a form needs them.
- React: `FormLayout` (`labels`, `children`, `ref`); on the server only its children.

## The form section (decided)

- `FormSectionElement` (`<ui-form-section>`): a section of a form: a header (the part `header`, a line below it) of
  its heading (`heading`, reflected; the part `heading`, the large text size) and its actions at the end (the slot
  `actions`, e.g. a small subtle button), above its fields (the default slot). No header without a heading and
  actions.
- No box (`display: contents`): its header and fields are items of the form layout's grid, the header across both
  columns, the fields lined up with the layout's others (the layout passes through it); outside a layout, items of the
  form's flow.
- A group for assistive tech (`role="group"`), named by its heading (`ariaLabel` of its internals).
- No `disabled`: a fieldset's `disabled` reaches only controls in its own tree, not those in a slot of a fieldset in
  a shadow root, so only a native `<fieldset disabled>` around the section disables every control in it (also plain
  inputs and other libraries' controls); the layout passes through that fieldset too.
- React: `FormSection` (`heading`, `actions`: a `ReactNode` in a `<span slot="actions">`, `children`, `ref`); on
  the server only its children.

## The status view (decided)

- `StatusViewElement` (`<ui-status-view>`): why
  there is nothing (else) to show, inline in a page (an empty list, no results, a panel without access) or as a
  screen of its own (not found, no access, an expired session, maintenance, an error). One element for both: the
  layout only decides the frame.
- Every part only when given: the brand (`headline`, `subheadline`, the slot `logo`, else the default logo; only with
  `headline`), the icon (the kind's or the slot `icon`'s; its ground only with one), the heading and the
  message (the kind's or the app's: `heading`, `message`), the app's extras (the default slot), the button
  (`actionLabel`, `action-label`), the footer (the slot `footer`, below a line), the hint (the slot `hint`). Without
  a kind and texts: nothing.
- `layout` (`StatusViewLayout`, reflected): `inline` (the default: no background of its own, the button as wide as
  its text) or `screen` (a card a bit above the middle of a screen that fills its container: the app gives the
  height, `100dvh` for the window; the heading a heading for assistive tech, the button as wide as the card; on a
  phone the card is the whole screen). The screen's CSS is `shared/screen-styles.ts`, internal.
- `kind` (`StatusViewKind`): `default` (none) or a preset: `empty`, `no-results`, `not-found`, `forbidden`,
  `expired`, `maintenance`, `error` (Tabler's icons on a light ground of the accent, `error`'s in the danger color),
  each with a heading and a message (`statusView<Kind>`, `statusView<Kind>Message` of the namespace `ui`;
  worded for both layouts: "Not found", not "Page not found").
- Invalid attributes (`layout`, `kind`) are the default, invalid properties throw a `RangeError`.
- The button is this package's (`primary`, `internal-status-view-button-<n>`, the part `action`); a click fires
  `action` (a plain bubbling `Event`). The theme and the texts from the provider, followed in place.
- React: `StatusView` (its props as properties; `icon`, `logo`, `footer`, `hint`: a `ReactNode` in a `<span slot>`
  each; `children` the extras; `onAction()`, `ref`); on the server nothing.
- Tests: `src/test/components/status-view/status-view.test.ts`, `src/test/react/app-frame-family.test.tsx`. Demo: the page "Status view"
  (`src/demo/status-view/status-view.md`, see "Pages written in Markdown").

## The login (decided)

- `LoginElement` (`<ui-login>`): the login screen's
  layout (the card of `shared/screen-styles.ts`, at least the window's height; an app that shows it in a box sets its
  `min-height`) and its buttons. The app gives the form and owns it (its fields, its `submit` handler, its checks):
  logins differ too much for built-in fields (SSO only, a tenant, a second factor).
- The app's form uses this package's fields (`autocomplete="username"`, `"current-password"`): inputs in open shadow
  roots, which password managers are expected to handle; no light DOM workaround for them.
- Attributes: `headline`, `subheadline` (the brand, only with `headline`; the slot `logo`, else the default logo), `heading` (the view's), `submit-label`, `submitting`, `error`.
- The submit button (`submitLabel`; none when empty): this package's primary button (`internal-login-button-<n>`, the
  part `submit`), as wide as the card. It calls `requestSubmit()` on the app's form (the first `<form>` in the default
  slot, slotted or inside a slotted element); the form has no submit button of its own. Enter submits too: this
  package's fields by themselves, a plain `<input>` through the login's `keydown` listener.
- `submitting` (boolean): set by the app while its handler runs: a spinner in the button, no second submit, the
  providers disabled. `error`: why the sign in failed, an alert above the submit button; the app clears it.
- The providers (OIDC, SSO): `providers` (`LoginProvider`: `{ id, label, icon? }`, the icon a CSS image in its own
  colors, or a framework's, see "Icons and content") and `signInWith(id)` (`null`: no buttons; nothing of OIDC in the package). Outlined buttons "Continue with
  {provider}" below the submit button, after a line "or" when the app gave content. The clicked one shows a spinner
  while its promise is pending, the others and the submit button are disabled; a rejected promise shows its message
  below them (else `loginProviderFailed`). Plain verbs, not `onSignIn`: React takes an `on…` prop of a custom element
  as an event listener.
- Slots: the default one (the form), `logo`, `footer` (below a line, only when filled), `hint` (below the card).
- Texts: `loginContinueWith` (`{ provider }`), `loginOr`, `loginProviderFailed`.
- React: `Login` (its props as properties, also `providers` and `signInWith`; `logo`, `footer`, `hint` in a
  `<span slot>` each; `children` the app's form; `ref`); on the server nothing.
- Tests: `src/test/components/login/login.test.ts`, `src/test/react/app-frame-family.test.tsx`. Demo: the page "Login" (`src/demo/login/login.md`,
  see "Pages written in Markdown"; its made-up server `server.ts`: `signIn()` and the provider "Acme ID" always fail).

## Icons and content

- Every `icon` of an item, an action, a provider (and the nav tree's `headlineIcon`) is an `IconContent` (`api/icon.ts`): the
  union of the members of the interface `IconTypes`. Its own is `image`: a CSS image (`url(…)` of an SVG), drawn as a
  mask in the color of its place.
- A menu item's `content` is an `ItemContent` (`api/content.ts`), the same with the interface `ContentTypes`. Its own is
  `node`: a function that makes a DOM node (not the node: a menu may be shown at two places, e.g. ⋯ and the right click).
- The entries `/react` and `/vue` extend both (`declare module`, in their `place-portals.ts`): `react`, a `ReactElement`; `vue`,
  a `VNode`. Each entry's `index.ts` names that file (`export type {} from './place-portals.js'`), else the built types
  would not have it. In a project with both entries an icon may be either, everywhere.
- The mechanism (`components/shared/app-content.ts`), for both:
  - The place (`internal-place-<n>`): `<Icon>` in the virtual DOM, `iconElementOf()` and `contentElementOf()` where an element builds
    its DOM itself (`previous`: the element of the last render again, so the content stays). The place's CSS gives an icon
    only the size and the `color`, no `mask` and no `background`. A CSS image it draws itself.
  - The container (`internal-content-<n>`): anything else is in one, a child of the element the app made, so in the app's
    own DOM: its CSS reaches it (`<IconUsers className="size-4" />`), as the data table's cells. A slot leads to it, passed on by each
    of this package's elements in between (`passContentOn()`: the shadow roots that do; a menu in the nav tree in the
    cockpit has three).
  - The renderer (`addContentRenderer()`, internal): the first that `matches` renders into the container, and unmounts when the place
    stays out of the document (a move is none). No renderer: a warning.
- A framework's is rendered by the component of the element it is in (a portal, a `<Teleport>`): everything around the
  component reaches it. In an element no component made (`<ui-nav-tree>` in JSX) by a root of its own, without contexts. All
  changes of a tick are one.
  - React: the portals are always the element's last child. With a text as its only child React would replace all the
    element's children when the text changes, the containers too.
- Added where the components are made (`use-ui-element.ts`, `create-component.ts`, the data tables), not by an import for
  its effect only, which a bundler drops (`sideEffects`).
- A slot for an icon (the app frame's, the status view's) is content as always, not an `IconContent`.

## The nav tree (decided)

- `NavTreeElement` (`<ui-nav-tree>`): the navigation
  tree of a sidebar: the groups as headings, the folders (collapsible, with an icon and a count, their items along a
  guide line), the items as buttons. No landmark of its own: the app wraps it in a `<nav>`. No resizing, no rail, no
  search.
- Rendered with `shared/vdom/` (JSX, like the data table) into its shadow root.
- `items` (`NavTreeItem`: `id`, `label`, `href`, `icon?`, `description?` the tooltip, `group?`, `folder?`, `menu?`,
  `badge?`), `folders` (`NavTreeFolder`: a folder's `icon` and `menu`, found by its `name` and `group`), `active`
  (the attribute; `aria-current="page"`, a mark at the start edge), `marked` (ids: a dot after the label),
  `collapsible-groups`, `group-display`, `density`. Invalid attributes are the default, invalid properties throw.
- The order: the groups and the folders by their first item; the items without a group first (a line in place of
  their heading), a group's items without a folder before its folders (`groups.ts`).
- A click on an item fires the cancelable `navigate` (`NavTreeNavigateDetail`: `id`, `href`; bubbling, composed): a
  router cancels it and navigates itself, else the item is opened by script (`location.assign()`). The tree never
  changes `active` itself.
- Nothing that navigates is a link (`<a href>`), in the nav tree, the top bar and the cockpit alike (the items, the
  cards, the tasks, the brand): they are buttons, so the browser shows no URL in its status line (at the window's
  bottom, over a taskbar). So no "open in a new tab" and no "copy link" from the navigation.
- An icon (see "Icons and content") has its row's text color (the active item's: the accent).
- A folder's items hang on its guide line, which ends at the last item's branch: a short branch (`1px`, the divider
  color) from the line to each item, none for the active one (its mark is on the line, `2px` from its highlight); the items `2.125em` high, a bit
  lower than those outside a folder (a `density` and a touch screen set their own).
- `collapsible-groups`: the group headings are toggles with a count ("Other", `navTreeOther`, for the items without
  a group). Open by default: the active item's group, the one without a name, and all while there are at most 30
  items. Folders are always collapsible, open by default. Open and closed are kept while the element lives, nothing
  across visits.
- Opening and closing slides (a grid row from `0fr` to `1fr`, 180 ms, none with reduced motion); closed, the items
  are `inert` and `aria-hidden`.
- `group-display="select"`: one group at a time, chosen in this package's select field on top
  (`internal-nav-tree-select-field-<n>`, always with a value, its label `navTreeGroup` only for assistive tech), the
  chosen group's items below without its heading. With one group only: as sections. The chosen group follows the
  active item.
- A row's menu (`menu` of an item or a folder: `MenuEntry`s, the menu button's): this package's menu button at the
  row's end (`internal-nav-tree-menu-button-<n>`: a ⋯, subtle, named "Actions for {label}", `navTreeActionsFor`; no
  tab stop: one per row would be too many), shown on hover and with the focus in the row, always on a touch screen;
  and this package's context menu around the row (`internal-nav-tree-context-menu-<n>`: the right click, the
  ContextMenu key, Shift+F10). No menus of its own, and no inline actions.
- A badge (`NavTreeBadge`: `text`, `tone`, `label`) at the end of a row: `neutral` muted text, the other tones a
  pill (`info` the accent, `danger` the danger color; `warning` and `success` fixed, the design language's status
  colors; the same pill as the badge element's, `shared/badge-styles.ts`), without text a dot; a `label` is read in place of the visible badge.
- Keys: Up and Down (Home, End) move between the items and toggles shown (not the menu buttons); at an end the key
  is left to the host. Right and Left as in a tree (the other way round right-to-left): on a closed toggle Right
  opens, Left goes to the parent's toggle; on an open one Right goes to its first item, Left closes; on an item Left
  goes to its folder's or group's toggle.
- `headline` (an attribute; `''`: none): a row on top, a plain text (no heading: the tree does not know its level in
  the page), with `headline-icon` before it (an attribute, `headlineIcon`: an icon like the rows', in the accent,
  `1.25em`; `''`: none; a framework's only as the property). With a headline, a line below the fixed head
  (the headline, the slot `top`, the group select), `0.75em` out on both sides like the list.
- Slots `top` and `bottom` (a filter; links, a user row): fixed above and below the list, their room only
  with content. With a height from the app (a flex item, or `height`), only the list scrolls
  (`overscroll-behavior: none`); without one, the tree is as tall as its content. The list reaches `0.75em` out on
  both sides (the app's padding), so the active item's mark is not cut off.
- The look from the package's theme, no keys of its own: the text color and the font inherited, the active item (with
  its icon) in the accent, the other icons in the text color, hover on `hoverBackgroundColor`, the rows' radius the buttons'. In a dark surface
  (`color-scheme: dark` on a parent) the theme's `light-dark()` values give its dark side. `density`: `compact`,
  `normal`, `comfortable`; a touch screen has rows of `2.75em` whatever the density.
- React: `NavTree` (its props as properties; `top`, `bottom` in a `<span slot>` each; `onNavigate(id, href)`: the
  app's router, with it the element's `navigate` is canceled; `ref`); on the server nothing.
- Tests: `src/test/components/nav-tree/nav-tree.test.ts`, `src/test/react/app-frame-family.test.tsx`. Demo: the page "Nav tree"
  (`src/demo/nav-tree/nav-tree.md`, see "Pages written in Markdown"; its `data.ts`).

## The top bar (decided)

- `TopBarElement` (`<ui-top-bar>`): one dark line with the brand, the navigation, the app's own content, the actions and the user. Rendered
  with `shared/vdom/` (JSX) into its shadow root.
- The navigation is the nav tree's data (`items`, `folders`, `active`; `NavTreeItem`), so an app shows the same
  navigation as a tree or as a bar:
  - An item without a group: an entry of the line, a button (icon, label, badge; its `description` the tooltip).
  - A group: an entry (its icon, its name, a chevron) that opens a two-pane menu. The icon from `groups`
    (`NavTreeGroup`: `name`, `icon?`; found by its name), in the accent like the items'; without one, none.
  - A folder of the items without a group: an entry with a menu of one pane, with the folder's icon (`folders`).
  - The active item's entry (`aria-current="page"`) and the entry of the group that has it (`aria-current="true"`):
    bright, bold, underlined in the accent.
  - An item's `menu` and a folder's `menu` are the nav tree's only.
- A two-pane menu: on the left the group's folders (icon, name; its items without a folder first, as "General",
  `topBarGeneral`), on the right the shown folder's items (icon, label, description of at most two lines, badge). All
  right panes lie in one grid cell (the hidden ones invisible and inert), so the menu keeps its height. A group of
  one pane: only the right side, with the folder's name as its heading (not when it is the entry's own name).
  - Shown when it opens: the active item's folder, else the first. A mouse over a folder shows it after 120 ms (on
    its way to the right pane it does not switch); a click or the focus at once.
  - The disclosure pattern of site navigation (WAI), its own code (not `createMenu()`: buttons in a tablist and its
    tabpanel are no menu items): the entries are buttons with `aria-expanded`. A click opens and closes; while one is
    open, a mouse over another entry switches to it; no opening on hover alone. Closed by choosing an item, Escape
    (the focus back on the entry), a pointer down outside the menu and the entries, and the focus leaving the bar.
  - A `popover="manual"` in the top layer, placed by CSS anchor positioning (the entry's start edge, the bar's
    bottom; at the entry's end edge where there is no room): the bar's ground, a line on top, square corners, the
    shadow downwards; it fades in with a tiny move down (none with reduced motion).
- "More" (`topBarMore`): the entries that do not fit. The list wraps into a second row that is cut off; the wrapped
  entries are counted after each render and on a resize (a `ResizeObserver`), not shown and inert, and listed in this
  package's menu button at the end of the line (a group's items under its name).
- A click on an item (also one of "More") fires the cancelable `navigate` (`NavTreeNavigateDetail`), like the nav
  tree's; one that nobody canceled is opened by script (`location.assign()`).
- Keys: Left and Right (Home, End) between the entries that fit and "More"; Down on a group opens its menu and goes
  into it; in the menu Up and Down (Home, End) in a pane, Right into the items, Left back to the folder.
- The brand (only with `headline`): the logo (in the accent; the slot `logo`, else the default logo), the headline and the `subheadline` beside it on
  one baseline (cut first), then a thin divider. With `startHref` (`start-href`; `''`: none) it is a button, whose
  click fires `navigate` with the id `''`; one that nobody canceled is opened by script.
- The end of the line: the slot `end` (the app's own), then `actions` (`TopBarAction`: an icon button of this
  package with a tooltip; with `menu` a menu button, else `onSelect`), then `user` (`TopBarUser`: the picture, else
  the name's initials; `null`: none) with `userMenu` (a menu button; the name and the `detail` are the heading of its
  first section; without a menu the avatar is no button).
- Its buttons and menus are this package's elements (`internal-top-bar-button-<n>`,
  `internal-top-bar-menu-button-<n>`). Their popups ("More", the actions, the user; `::part(menu)`) have the look of
  the two-pane menus: the bar's ground, a line on top, square corners, the shadow downwards, touching the line; a
  submenu beside its parent, a line around it. The items are the package's menu's.
- Always dark (`color-scheme: dark` on the bar and its menus): the theme's `light-dark()` values give their dark
  side, also in the popups and in the slots' content. Its ground (`#272a2f`) is its own: the theme has no key for a
  dark surface. No light variant.
- Not in it: a search, an app switcher, a kebab menu, item menus, a taskbar; no phone layout of its own (in a narrow
  bar everything is in "More").
- Texts: `topBarNavigation` (the navigation's name), `topBarMore`, `topBarGeneral`, `topBarAccount` (`{ name }`).
- React: `TopBar` (its props as properties; `logo`, `end` in a `<span slot>` each; `onNavigate(id, href)` like the
  nav tree's; `ref`); on the server nothing.
- Tests: `src/test/react/app-frame-family.test.tsx`, `src/test/components/top-bar/` (`top-bar.test.ts`; `top-bar.browser.test.ts`: "More" and the popover need
  layout). Demo: the page "Top bar" (`src/demo/top-bar/top-bar.md`, see "Pages written in Markdown").

## The cockpit (decided)

- `CockpitElement` (`<ui-cockpit>`): the
  frame of an app: its navigation, the app's content (the default slot) and a start page. Rendered with
  `shared/vdom/` (JSX) into its shadow root.
- One set of data for all its parts: `items`, `folders`, `active` (the nav tree's), `groups`, `headline`,
  `subheadline`, `actions`, `user`, `userMenu` (the top bar's); the slots `logo`, `end` and `start-page`.
- `nav` (`CockpitNav`; an invalid attribute is `top`, an invalid property throws):
  - `top` (the default): this package's top bar (`internal-cockpit-top-bar-<n>`) over the content, the app's slots
    passed on to it (a `<slot>` in each of its slots).
  - `side`: a dark sidebar (`16.25em`, the top bar's ground, `color-scheme: dark`) beside the content: the brand
    (the headline above the subheadline), this package's nav tree (`internal-cockpit-nav-tree-<n>`; it scrolls), the
    slot `end`, and a foot with the user (the avatar, the name, the `detail`; with `userMenu` a menu button that opens
    upwards) and the actions.
  - Narrower than 720px (its own width, a `ResizeObserver`), whatever `nav`: a dark head line (a ☰ button in the
    accent, the headline) over the content, and the sidebar as a drawer: a modal `<dialog>` at the start edge that slides in
    (none with reduced motion), with a close button in its brand line. Closed by a choice (`navigate`), the close
    button, Escape and a click on the backdrop.
    - What the app pins (`pinned: true`) is at the head line's end, at hand without the drawer: a group
      (`NavTreeGroup`: a button with its icon in the accent, else its name's initials, and this package's menu of its
      items, those without a folder first, then a section per folder; the group stays in the drawer's tree), an
      action (`TopBarAction`) and the user (`TopBarUser`: only the avatar, with `userMenu` a menu button). A pinned
      action and the pinned user are not in the drawer's foot then. Outside the narrow layout `pinned` does
      nothing.
- It fills its container (`height: 100%`; the app gives the height, `100dvh` for the window); only the content
  scrolls (`overscroll-behavior: none`), on the theme's `backgroundColor`.
- The start page (`startPage`, `start-page`): while `active` is `''`, in place of the app's content (the slot stays,
  hidden): the headline as its title with the subheadline, a filter, and the items as cards (a button each: the icon on
  a light ground of the accent, else the label's initials in a frame; the label; the description of at most two
  lines), in the nav tree's order: the items without a group first (no heading), then a group's items without a
  folder (the group's name), then each folder (its name and icon). At most `67.5em` wide, cards of at least `15em`.
  - The filter (this package's text field, `internal-cockpit-text-field-<n>`, clearable; its label only for
    assistive tech): every word must be in the label, the description, the group or the folder; sections without a
    match go, "Nothing matches your search." (`cockpitNoMatches`) when none is left. Enter opens the first card,
    Escape clears it, Down goes to the first card. It is emptied when an item becomes active.
  - The slot `start-page`: the app's own start page, in place of the whole built-in one (title, filter, cards);
    shown like it, and the brand leads to it. Read from the element's children at each render, so the cards never
    show before it. No way to add to the built-in page: an app that wants the cards in its own page makes them.
  - With a start page the brand (the top bar's, the sidebar's, the head line's) is a button that leads to it
    (`startHref`, `start-href`, `#` by default): a click fires `navigate` with the id `''`.
  - Built in, not an element of its own: the app writes nothing for it and gives its data once.
- The cockpit never changes `active` itself, and loads nothing: a click on an item, a card, a task or the brand
  fires the cancelable `navigate` (`NavTreeNavigateDetail`), the app's router sets `active` and the content; one
  that nobody canceled is opened by script (`location.assign()`). All of them are buttons (see "The nav tree").
- The taskbar: with open items (`open`: their ids, in the taskbar's order; a property, `[]` by default; an id of no
  item is not shown), a bar below the content (`2.75em`, on `hoverBackgroundColor`, a line on top), in both `nav`s,
  not in the narrow layout.
  - The open items are the app's, like `active`: it adds an item it opened and removes one on `close`
    (`CockpitCloseDetail`: `id`; bubbling, composed, not cancelable). The cockpit opens and closes nothing itself.
  - A task: a button (the item's icon in the accent, else its label's initials in a frame; the label, cut with an
    ellipsis; no tooltip) whose click fires `navigate`, and a close button (×, "Close {label}":
    on the active task, under the pointer and with the focus in the task; always without hover). At most `12.5em`
    wide, at least `6em`: then the bar scrolls sideways (`overscroll-behavior-x: none`), the active task kept in
    view.
  - A task's context menu (this package's context menu element around it, `internal-cockpit-context-menu-<n>`: the
    right click, the ContextMenu key and Shift+F10 on a task; `task-menu.ts`: `taskMenuOf`): Close, Close others,
    Close to the right, Close all, each with an icon (Close: Tabler's ×; the others the package's own, in the line
    icons' style: a task as a small upright tab, an × for what goes). An entry that would close nothing more than
    "Close" is left out. Each closed task is a `close`, in the taskbar's order with the active one last: the app
    shows another item only once. No ⋯ button (the tasks are narrow).
  - The active task like a tab hanging from the content: the content's ground, a line in the accent on top,
    `aria-current="page"`.
  - A toolbar (`role="toolbar"`, "Open pages") with one tab stop (the active task, else the first): Left and Right
    (the other way round right-to-left), Home and End move between the tasks; Delete closes the focused one, so does
    a middle click. A task closed from inside the bar (the app sets `open` while `close` is dispatched): the focus
    goes to the task with the tab stop.
  - `nav="side"`: the open items are the nav tree's `marked` (a dot after their labels).
- Not in it: a search panel, an app switcher, a rail, a bottom bar, loading of apps, settings menus.
- Texts: `cockpitNavigation`, `cockpitOpenNavigation`, `cockpitCloseNavigation`, `cockpitFilter`, `cockpitNoMatches`,
  `cockpitOpenItems`, `cockpitClose` (`{ label }`), `cockpitTaskClose`, `cockpitTaskCloseOthers`,
  `cockpitTaskCloseRight`, `cockpitTaskCloseAll`.
- React: `Cockpit` (its props as properties; `logo`, `end` in a `<span slot>` each; `startPage`: `true`, or an element, the app's own start page (in the slot `start-page`, by `rowSlot`); `children` the app's content;
  `onNavigate(id, href)` like the nav tree's, `onClose(id)` on `close`; `ref`); on the server only its children.
- Tests: `src/test/react/app-frame-family.test.tsx`, `src/test/components/cockpit/` (`cockpit.test.ts`; `cockpit.browser.test.ts`: the narrow layout and the
  drawer need layout). Demo: the page "Cockpit" (`src/demo/cockpit/cockpit.md`, see "Pages written in Markdown").

## The app frame (decided)

- `AppFrameElement` (`<ui-app-frame>`): the frame of one app (a micro-app in a page, or in a cockpit's content): its header, and the app's
  content (the default slot) below it. Rendered with `shared/vdom/` (JSX) into its shadow root.
- The header's line: the app's icon (the slot `icon`, in the accent, no ground), its title
  (`heading`, an `h1`), its modules as tabs, the slot `end`, Back and Forward. Below it the breadcrumb. A light
  surface (the theme's `backgroundColor`, a line below the line); not selectable. Sticky: in a frame as high as its
  content the header stays on top.
- The modules (`modules`: `AppFrameModule`, a link `AppFrameLink`: `id`, `label`, `href`, `icon?`, or a folder
  `AppFrameFolder`: `id`, `label`, `icon?`, `children`, links only: two levels at most), `active` the current one's
  id (also a folder's link): a button each (`aria-current="page"`: in the accent, a line on the header's line); a
  folder this package's menu button (`internal-app-frame-menu-button-<n>`) of its links as radio items, current
  while it holds the active one. The icons: see "Icons and content".
- The title's switcher (`switcher`: `AppFrameLink`s, `activeSwitcherItem`, the attribute `active-switcher-item`):
  with entries the title is a menu button of the apps as radio items, this one checked; without, text.
- The breadcrumb: "Home" (`appFrameHome`; it leads to `homeHref`, `home-href`, `/` by default), then `crumbs`
  (`AppFrameCrumb`: `label`, `href?`); the last one is the current page (text, `aria-current="page"`; on the app's
  start page, without crumbs, "Home" is). The slot `crumb-<index>` replaces a crumb's label (a framework's content:
  a name that is loaded).
  - `hideBreadcrumb` (`hide-breadcrumb`, reflected): no breadcrumb, for an app without pages below its modules (the
    demo's home); a phone's header then keeps the icon and the title.
- Back and Forward (`back`, `forward`: `AppFrameStep | null`, `{ page? }`; `null`: not possible, the button
  disabled; both `null`, the default: no buttons): this package's button (`internal-app-frame-button-<n>`), named
  "Back" or "Back to {page}" (also its tooltip).
- It never changes the URL itself. A click on a module, a crumb, "Home" or an entry of the switcher fires the
  cancelable `navigate` (`AppFrameNavigateDetail`: `href`; bubbling, composed): a router cancels it and navigates
  itself, else the page is opened by script (`location.assign()`). Back and Forward fire the cancelable `back` and
  `forward`; not canceled, a step in the browser's history. All of them are buttons (see "The nav tree").
- By the header's own width (container queries, `app-frame-header`; no script): below `56em` the tabs are one menu
  button (the current module's label, else "Modules"; a folder's links under its label); below `40em` no Back and
  Forward; below `37.5em` (a phone) one row: below the app's start page (`data-crumbs`) the crumb before the
  current one ("‹ Boards", at most 40% of the row; "Home" below a module's start) and the current page in place of
  the icon and the title, the modules' menu as an icon, no breadcrumb line; on the start page the icon and the
  title. The breadcrumb's own crumbs are shown in the row (the header's line `display: contents`), so a crumb's slot
  is used once.
- The content: `1em` below the header, filling the rest of the frame (`height: 100%`: the app gives the height);
  each slotted child grows and scrolls itself.
- Not in it: the modules as a tree beside the content with a rail (`nav="tree"`), a link to a cockpit around it, a
  description in the switcher's entries, the names of the pages of Back and Forward as slots.
- Texts: `appFrameModules`, `appFrameBreadcrumb`, `appFrameHome`, `appFrameBack`, `appFrameForward`,
  `appFrameBackTo` (`{ page }`), `appFrameForwardTo` (`{ page }`).
- React: `AppFrame` (`heading`, `modules`, `active`, `homeHref`, `switcher`, `activeSwitcherItem`, `back`,
  `forward`, `children`, `ref`; `icon` and `end`: a `ReactNode` in a `<span slot>`; `crumbs`: the React entry's
  `AppFrameCrumb`, its `label` a `ReactNode`: a text is the element's, anything else in the crumb's slot).
  `onNavigate(href)`, `onBack()`, `onForward()`: the app's router; with one, the element's event is canceled. On
  the server only its children.
- Tests: `src/test/components/app-frame/` (`app-frame.test.ts`; `app-frame.browser.test.ts`: the header by its
  width), `src/test/react/app-frame.test.tsx`. Demo: the page "App frame" (`src/demo/app-frame/app-frame.md`,
  see "Pages written in Markdown"; its `data.ts`).

## The page header (decided)

- `PageHeaderElement` (`<ui-page-header>`): the header of a page: its title
  (`heading`, an `h2`, the part `heading`) with its badges after it (the slot `badges`, e.g. a status in a
  `<ui-badge>`), its subtitle below, muted (`subheading`, the part `subheading`), and its actions at the end of the line (the slot `actions`,
  e.g. buttons). Each part only when given. A block (the part `header`).
- `heading` and `subheading` are texts (attributes, reflected); what is more than a text is the app's, in the slots.
- In a narrow header the actions wrap below the title (a flex row that wraps: no script, no query). Not selectable,
  like the toolbars. The look from the package's theme, no keys of its own; no texts.
- A page of a record (the header, tabs, the record's fields, "Edit" and "Delete") is a composition of the app's,
  not an element here.
- React: `PageHeader` (`heading`, `subheading`, `badges` and `actions`: a `ReactNode` in a `<span slot>` each,
  `ref`); on the server nothing.
  - A slot that is a row of the element (`badges`, `actions`; the form section's `actions`; `end` of the top bar, the
    cockpit and the app frame) gets its content by `rowSlot` (`react/row-slot.ts`): the `<span slot>` has no box of its
    own (`display: contents`), so the content's parts are the row's items, with its gap, like the element's own
    children.
- Tests: `src/test/components/page-header/page-header.test.ts`, `src/test/react/page-header.test.tsx`. Demo: the
  page "Page header" (`src/demo/page-header/page-header.md`, see "Pages written in Markdown").

## The tree view (decided)

- `TreeViewElement` (`<ui-tree-view>`): a tree of nodes of any depth, one of them selected: folders, categories, an
  outline. Not the nav tree, which is a navigation of links in groups and folders.
- `nodes` (a property: `TreeViewNode` with `id`, `label`, `icon` (see "Icons and content"), `disabled`,
  `children`), `selected` (an attribute, reflected; `''`: none), `expanded` (a property: the ids of the expanded
  nodes; set: exactly these), `label` (the tree's name for assistive tech).
- The user: a click on a node (Enter, Space) fires `select` (`detail.id`, cancelable) and selects it; a click on the
  selected node expands or collapses it, like its chevron, and fires `toggle` (the app reads `expanded`). A disabled
  node is not selected, and still expands.
- The element keeps which nodes are expanded, and expands the path to the selected node whenever that one or the
  nodes change (so it shows); the user may collapse it again.
- ARIA's tree: `role="tree"`, a node an `<li role="treeitem">` (`aria-level`, `aria-selected`, `aria-expanded` only
  with children, `aria-disabled`) with its row and, while expanded, its children's `<ul role="group">`. One tab stop
  (the node focused last, else the selected one, else the first); the arrows up and down through the nodes that
  show, right expands or moves to the first child, left collapses or moves to the parent, Home and End.
- A render builds the list anew and gives the focus back to its node. The look from the package's theme, no keys of
  its own; no texts. The part `tree`.
- React: `TreeView` (`nodes`, `label`, `selected` and `expanded` controlled only when given, `onSelect(id)`,
  `onToggle(expanded)`, `ref`); on the server nothing.
- Tests: `src/test/components/tree-view/tree-view.test.ts`, `src/test/react/tree-view.test.tsx`. Demo: the page
  "Tree view" in "Data" (`src/demo/tree-view/tree-view.md`, see "Pages written in Markdown"; its `data.ts`); the file center's side tree and Move dialog.
- Later, not in it: see "Later".

## The choice fields (decided)

- Three kinds, by where the options come from: `SelectFieldElement` (a fixed list, `options`; the input read-only,
  typing jumps to an option), `ComboFieldElement` (a fixed list, narrowed by typing: the label contains the text),
  `AutocompleteFieldElement` (loaded while typing: `load(query, signal)`, `null` for none; `minQueryLength`, `1` by
  default, `0` loads on opening, negative throws). The keys, the list, its placing and its texts are the combo's
  (`createCombo`, `comboPopup` with a theme from the forms' theme; see "The combo").
- An option: `FieldOption` (`value`, `label`, `description` as a second line, `disabled`).
- The options of the select and the combo field: the property `options`, or as markup, the field's option elements
  (`FieldOptionElement`, suggested tag `<ui-option>`; its direct children): the text is the label, `value` the value
  (without the attribute: the label), `description`, `disabled`. Never shown themselves (`hidden`).
  - The field knows no tag: an option element is a child with the internal `[readOption]`, and tells its parent
    field when it comes, goes or changes (`[syncOptions]`; `shared/option-channel.ts`, no entry exports the
    symbols), so one defined after its field counts too.
  - The property `options`, once set, replaces the option elements for good.
  - Only text: no content of the app's in an option.
- `value` is an attribute too (the choice fields'): the start value of a field written as markup; it sets the value
  like the property, which is not written back to it.
- One value, or several with `multiple` (chips, each with a remove button; Backspace removes the last).
  - `maxChips` (`max-chips`): how many values show as chips, the rest as one chip `+N` (no remove button; read as
    "N more", `chipsMore`, the part `chip chip-more`); `0`: the values as text, separated by commas, on one line, cut
    off with an ellipsis (the part `values`). `Infinity` (the default, no attribute): every value a chip.
  - The chips and the input are in a box of their own (`.values`) that wraps onto more lines; the clear button and the
    chevron stay at the end of the frame, beside it. As text (`maxChips` 0) the box does not wrap: the text gives way. A negative
    number throws a `RangeError`, a missing or invalid attribute is the default.
    `value: string` (the first, `''` for none; setting it sets `values`) and `values: readonly string[]`.
    `selectedOptions`: the options of the values (a value without a known option has itself as its label); settable in
    the autocomplete only, where options come and go (a value set by the app needs its label). The labels of picks are
    remembered.
- Setting `value`, `values` or `selectedOptions` is no change by the user; a form's reset goes back to the values the
  app set last.
- A field that is not `required` has a clear button (×) once it has a value; a required one cannot be emptied. The
  select and combo fields have a chevron (opens and closes the list). Both buttons are out of the Tab order and keep
  the focus in the input.
- Like the text field: the label, the description, the message after the user-invalid rule, the custom validity,
  `valueMissing` for a required field without a value, form-associated (one entry per value under `name`; a single
  field's empty value `''`), a disabled fieldset.
- Events: `input` and `change` on every pick and removal by the user; the typed text's own events stay inside.
- The select field's `variant` (`SelectFieldVariant`, the attribute reflected; not the combo or the autocomplete
  field): `default` a form field, `subtle` a quiet control outside a form (a page size, a view's setting): no frame, a
  background only under the pointer, the buttons' radius, and as wide as its value. An invalid attribute is `default`,
  an invalid property throws.
  - Its width without `field-sizing` (not in every browser): the input's text again in a hidden sizer beside it (its
    value's label, else the placeholder), the input over it.
  - The chevron is a part (`chevron`) of the select and the combo field: a host hides it for a mark of its own in its
    place.

## The combo (decided)

The behavior of a select, combobox or autocomplete (`createCombo()`), and a ready, themeable popup (`comboPopup()`), or
headless (the client renders the popup from the state). Internal: the choice fields' engine.

- `createCombo(config)`: the client's `inputElement` and `popupContainer`, optional `anchorElement` (default: the
  input; e.g. the field's frame), `items`, `render`, the accessors, `selected` (the start). The combo inserts nothing
  into the client's DOM (React or Lit own it), except what `comboPopup()` renders into the popup container.
- `render(state, combo)` (optional) is called on every change (also the first time, inside `createCombo`; `combo` is
  there already), synchronously, and so is every listener of `subscribe(listener)` (several; React's
  `useSyncExternalStore` with `combo.state`; returns the unsubscribe). `combo.popupContainer` is the config's. The
  state (`ComboState`, frozen, a new one each time): `open` (the popup is shown), `query`, `options` (in the order to
  show), `activeIndex`, `selected`, `loading` (a load slower than 100 ms), `error`, `multiple`, `disabled`,
  `listboxId` and `optionId(index)` (the ids the client gives its `role="listbox"` and `role="option"` elements: the
  input's `aria-controls` and `aria-activedescendant`), `isSelected(item)`, `isDisabled(item)`, `getLabel(item)`,
  `getGroup(item)` (the settings').
- The library's popup: `comboPopup({ theme, i18n, renderOption })` gives a `render`. It renders into the popup
  container, on every change, anew: the listbox (`aria-multiselectable`), a `role="group"` with its heading where
  the group changes, the options (`aria-selected`, `aria-disabled`, `data-active`; the selection mark, an empty
  `combo-popup__selection-mark` drawn by the theme's CSS, and the content, `combo-popup__option-content`:
  `renderOption(item)`, a string or a `Node`, default the label), a pointer over an option highlights it, a click
  picks it; and the status line (`role="status"`): a failed load, "Loading…" while there are no options yet,
  "No matches" for typed text, else hidden. The status element stays from render to render (only the listbox is
  new), its text set only when it changed: a live region is announced when its text changes, not when it appears. The chips stay the client's (a `render` of its own calls the popup's and
  renders them).
  - The look: `theme` (`ComboTheme`, CSS values, `<area><state><cssProperty>`; default `createComboTheme()`):
    a stylesheet per theme (its `var(--param-…)` replaced, no custom properties), adopted into the popup's
    document or shadow root, scoped to `.combo-popup[data-theme='n']` (the container gets the class and the theme's
    number, so popups with different themes share a document). The container has the look: border, background,
    shadow, `padding: 3px`, `margin-block: 4px`, its own `maxHeight`, scrolling
    (`overscroll-behavior: none`). BEM inside: `combo-popup__listbox`, `__group`, `__group-label`, `__option`,
    `__selection-mark`, `__option-content`, `__status`.
  - An option's look: `optionActive…` (highlighted), `optionSelected…` (picked: background, text color, font
    weight; none by default, only the mark), `optionSelectedActiveBackgroundColor` (both; default the highlight's).
  - The selection mark (`selectionMark…`: a tick, a checkbox or any shape): its position
    (`'start' | 'end' | 'none'`, turned into `order` and `display`; a hidden unpicked mark keeps its room, so the
    options line up), its icon and color, and a second layer behind it (`…SecondaryIcon`, `…SecondaryColor`, for a
    two-color icon; `none`). An icon is a CSS image drawn as a `mask` (`::after`, the secondary `::before`) filled
    with its color; a layer with the icon `none` is not drawn (a mask of `none` would fill the whole square).
    The single mode: shown on picked options only. The multiple mode (`selectionMarkMultiple…`): its five keys are
    optional, taken from the single mode's; an unpicked option there has its own (`selectionMarkMultipleUnselected…`,
    e.g. an empty box; `none` by default). The default: the design language's tick at the start, in both modes.
  - The texts (namespace `ui`; `comboLoading`, `comboNoMatches`, `comboLoadError`): read on each render, no subscription to
    the adapter's `onChange` (they only show while the popup is open; an empty `update()` renders again).
- The client's events call the combo: `highlight(index)` (a pointer over an option; a disabled one is ignored),
  `pick(index)` (a click), `remove(item)` (a chip's remove button), `open()`, `close()`, `toggle()` (a chevron
  button; `open()` puts the focus into the input, whose blur closes the popup again). A press in the popup keeps the
  focus in the input (the combo prevents its `pointerdown`); a chip's button is the client's, so it does the same.
- The ARIA links (`aria-controls` to the listbox, `aria-activedescendant` to the highlighted option): the combo finds
  the client's elements inside the popup by their ids (`listboxId`, `optionId()`), after each render and again in the
  next animation frame (for a framework that renders later), and links them by element reference
  (`ariaControlsElements`, `ariaActiveDescendantElement`). Such a reference reaches from inside a shadow root out to
  its ancestors' trees, so `inputElement` may be a field component's inner input (in its shadow root) while the popup
  is in the page; ids would only work within one tree. Without element references (a test's DOM), the ids as
  attributes. So any field component with a real `<input>` is supported: the client passes that input.
- After a keyboard move, the highlighted option is scrolled into view (`scrollIntoView({ block: 'nearest' })`) in the
  next animation frame, by its id inside the popup: a framework may render later than `render` is called.
- `open` (and so the popover) only with something to show: options, `loading`, `error`, or typed text (then the
  popup says "No matches"). `aria-expanded` follows it.
- The popup: the container becomes a `popover="manual"` in the top layer (never clipped, also inside a dialog),
  marked `data-combo-popup`, placed by CSS anchor positioning: the anchor gets an inline `anchor-name`, the popup
  `position-anchor` (a name per combo, only known at run time; inline, in the anchor's tree, since the names are
  tree-scoped). The combo's only CSS (`:where()`, so the client overrides any of it): below the anchor, above it when
  it does not fit there, at least as wide, cut to its room only when it fits on no side (the menu's rule, see "The
  menu"; `--combo-popup-fit`, `--combo-popup-squeeze`), `margin: 0`, `inset: auto`; hidden when the anchor scrolls out of view. The look (border, background, padding,
  scrolling, its own `max-height`, `margin-block`) is `comboPopup()`'s, or a headless client's.
- Items: any type `T`. An array (filtered by `filter`, at once; default: the label contains the text, any case) or a
  source `(query, { signal }) => T[] | Promise<T[]>`, which filters itself: called with `''` on opening (the old
  options are gone at once), on typing after `debounce` ms without a keystroke (200 by default; the old options stay
  meanwhile), the older query aborted. The options of the current query are reused on reopening.
- `minQueryLength` (0 by default): with less typed text (trimmed), no options and no load; the popup stays closed.
- Accessors: `getValue` (identity; default the item), `getLabel` (default `String(item)`: the input's text, the
  type-ahead, the default filter, the popup's default option content), `getGroup` (orders the options by group, the
  groups in the order they first appear; the popup draws the headings), `isDisabled`.
- The state's `selected` is the picked items, not their values: an async source's value alone has no label.
  `onChange` only for the user's changes; `setSelected()` sets them from outside without it. `update()` changes any
  setting live (an `undefined` field changes nothing); new items refresh an open popup. `destroy()` gives the
  elements back as they were (the input's attributes, `readOnly`, the inline styles, the popover).
- The combo sets on the input: `role="combobox"`, `aria-haspopup`, `aria-expanded`, `aria-controls`,
  `aria-activedescendant`, `aria-autocomplete="list"` (editable), `autocomplete="off"`, `readOnly` (a select) and
  `disabled` (`disabled`).
- Keyboard and selection (the WAI-ARIA combobox pattern):
  - `editable: false` is a plain select: the input read-only, typing jumps to an option by its first letters (within
    500 ms one search; the same letter again goes through the options with it).
  - ↓/↑ open (the selected option highlighted, else the first or last) and move (no wrap, disabled ones skipped);
    Alt+↓ opens without a highlight, Alt+↑ closes; PageDown/PageUp by 10; Home/End: the caret (a select: the first or
    last option).
  - Enter picks; open without a highlight it closes; closed, it submits the form (a select: opens). Space: a select
    opens or picks.
  - Escape closes (closed, an editable one clears the typed text). Tab closes without picking.
  - Backspace in an empty input removes the last pick (`multiple`).
  - Typing opens, filters and highlights the first match; no preview of the highlighted option in the input.
  - A click on the input opens (a select's toggles).
  - Single: a pick sets the value, shows its label and closes; unpicked text goes back to the label on blur; an
    emptied input clears the value (on blur). Multiple: a pick toggles, the popup stays open, the typed text clears
    (the whole list again), the highlight stays on the toggled option.

## The menu (decided)

The behavior of a menu (`createMenu()`, public: data-table renders its menus headless with it): the trigger, the
keys, the focus, submenus, a context menu, showing and placing the popup. On top of it the ready popup menu
(`createPopupMenu()`, internal: the menu button's) of items of a fixed type (`MenuEntry`), which builds its submenus
itself. Or, headless, the client renders items of any type from the menu's state (`render(state)`, `subscribe()`).

- `createMenu(config)`: the client's `popupContainer`, optional `triggerElement` (none: a context menu or a submenu),
  `anchorElement` (default: the trigger), `parent` (a submenu), `items` (any type `T`), `onSelect`, `render`, the
  accessors. The menu inserts nothing into the client's DOM.
- Headless: `render(state)` (optional) and every listener of `subscribe(listener)` are called on every change
  (`render` also the first time, inside `createMenu`), synchronously. The state (`MenuState`, frozen, a new one each
  time): `open`, `items`, `activeIndex`, `submenuIndex` (the item whose submenu or item menu is open: its
  `aria-expanded`; a sheet hides its menu meanwhile), `itemId(index)` (the id the client gives each item's element, `role="menuitem"`,
  `menuitemcheckbox` or `menuitemradio`), `isDisabled(item)`.
- The client's events call the menu: `highlight(index)` (a pointer over an item; `-1` when it leaves the items; a
  disabled one ignored), `select(index)` (a click), `toggleItemMenu(index)` (an item's ⋯), `open(at?)` (`at`: `'first'`, `'last'`), `openAt(x, y, at?)`, `close(returnFocus?)`, `toggle()`.
- The ARIA: the trigger gets `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls` to the popup; the popup
  `role="menu"`, `tabindex="-1"`, and `aria-activedescendant` to the highlighted item (found by its id inside the popup,
  after each render and again in the next animation frame, for a framework that renders later). By element reference
  (`ariaControlsElements`, `ariaActiveDescendantElement`; they reach out of a shadow root, e.g. a trigger inside a
  component), else by id (a test's DOM; the popup gets an id when it has none). The roles of the items, `aria-checked`
  and `aria-disabled` are the client's.
- The focus: on the popup itself while open (the highlighted item by `aria-activedescendant`), not on the items: the
  client manages no `tabindex`. Closed from the keyboard or by a choice, it goes back: to the trigger (or
  `returnFocus()`, e.g. a tree row whose ⋯ is no tab stop), a submenu's to its parent's popup, a context menu's to
  what had it before.
- The trigger: a click toggles (from the keyboard, Enter or Space, a click without pointer details: at the first item);
  ↓ opens at the first item, ↑ at the last.
- In the popup (only its own keys: `event.target` is the popup): ↑ and ↓ move and wrap around (the WAI menu pattern;
  the combo's listbox does not wrap), disabled items skipped; Home, End; typing jumps by the first letters (within
  500 ms one search; the same letter again goes on through the items with it); Enter or Space choose (a submenu's item
  opens it at its first item); Escape closes (the focus back); Tab closes the whole chain without being prevented, so
  the focus moves on from the trigger. A pointer down outside (the trigger, the popup and an open submenu are inside)
  closes it.
- An item menu (`itemMenu(item)`, a menu created with `parent`, like a submenu): the menu of an item that stays an
  action (choosing it calls `onSelect`). → (only when the item has no submenu), the ContextMenu key and Shift+F10 on
  the highlighted item open it at its first item; `toggleItemMenu(index)` (the client's ⋯; a click again closes it)
  without a highlight. Placed, closed and counted like a submenu (`submenuIndex`, ← and Escape, one at a time). The
  popup prevents the browser's own context menu.
- A choice: `onSelect(item)`, after the menu (and its whole chain) closed; `keepOpen(item)` keeps it open (a check or
  radio item; their state is the client's). An item with a submenu (`submenu(item)` gives it) opens it instead (a
  click again closes it).
- Submenus: a menu created with `parent` (a `MenuHandle`: any `Menu<T>`, what does not involve its items), returned by
  the parent's `submenu(item)`. Opened at the parent's item (its element, found by id; moved there again when the
  parent renders a new element), `right-start` by default; → opens it, ← and Escape close it (the focus back on the
  parent's popup). One open at a time; closing the parent closes it; a pointer down in it counts as inside the parent;
  a pointer down on another item of the parent closes it. Its popup must not be inside the parent's popup (its keys and
  clicks would reach the parent). No opening on hover.
- A context menu: `openAt(x, y, at?)` (the pointer's position, or a corner of the focused element from the keyboard:
  the ContextMenu key, Shift+F10, which the client listens for). `data-at-point`, fixed at the point (inline `left`,
  `top`: only known at run time), on the other side of it where there is no room, else moved into the window (8px
  from its edges).
- The popup: a `popover="manual"` in the top layer, marked `data-menu-popup`, placed by CSS anchor positioning (the
  anchor gets an inline `anchor-name`, added to a list it may have, e.g. a tooltip's; the popup `position-anchor`).
  `data-placement` (`MenuPlacement`): `bottom-start` (the default), `bottom-end`, `top-start`, `top-end`, `right-start`,
  `right-end`; the CSS (`:where()`, so the client overrides any of it) flips it where there is no room, `margin: 0`,
  `inset: auto`; hidden when the anchor scrolls out of view. The look is the popup menu's, or a headless client's
  (also its gap, `margin`, its own `max-height`, its scrolling, and a bottom sheet).
  - The first place that holds the whole popup, in the tries' order (`position-try-order: normal`): the placement,
    then its flips. Only when none does, the popup is cut to its room (`max-height: stretch`, which counts its
    margin; it scrolls): on the first side with room for a few items (`--menu-popup-fit`: at least `10em`), else on
    the placement's side whatever its room (`--menu-popup-squeeze`).
  - The popup menu's theme has no fixed limit (`maxHeight`: the window's height): a menu scrolls only without room for it.
  - No `max-height: 100%` on the popup itself, and not by the most room (`most-height`): a browser then lays the
    popup out in a room of a few pixels too, and keeps the width of the scrollbar it has there.
- A child menu of the popup menu (a submenu, an item menu; `data-child` on its popup) opens beside its item, like a
  desktop's menus: on its right, its first item level with the item, else on its left (a menu at the window's end
  edge); else upwards, its last item level with it, on the right, else on the left; only without room on both sides
  below the item, else above it, its end at the item's end, over the parent's items (`--menu-popup-up`, `-below`,
  `-above`: global `@position-try` names, the same for every theme); with room nowhere, beside its item and cut to
  its room (`--menu-popup-squeeze`). So it works in a narrow window too. A headless client keeps the core's flips (`:where()`)
  or writes its own.
- A popup at another element's edge (a flyout touching the sidebar's right edge, a dropdown whose top is the bottom
  of a toolbar): no setting, the client's CSS. The placement rules are `:where()`, so the client names its element
  and moves the popup's edge there; the name must be in the popup's tree (anchor names are tree-scoped: the same
  document or shadow root). A popup menu's own gap (`margin: 4px`) goes too, for a popup that touches the edge
  (`margin: 0`).
  ```css
  .sidebar { anchor-name: --sidebar; }
  .flyout[data-placement^='right'] { left: anchor(--sidebar right); }
  .toolbar { anchor-name: --toolbar; }
  .dropdown[data-placement^='bottom'] { top: anchor(--toolbar bottom); }
  ```
- A popup as wide as its anchor (a select-like list): the client's CSS, like the edge.
  ```css
  .group-select[data-placement] { width: anchor-size(width); min-width: 0; }
  ```
- The popup menu: `createPopupMenu({ items, container, triggerElement?, anchorElement?, placement?,
  returnFocus?, sheet?, theme?, i18n? })` gives a `PopupMenu` (`open`, `openAt`, `close`, `toggle`, `update`,
  `destroy`).
  - An item's text: the `label`, with a `description` a second line below it (muted, smaller); with `content` the app's own look
    in place of both. The icon, the mark, the end stay. With either the label is the item's `aria-label`, the
    description its `aria-description`. Content has no controls: a menu item has none. It and a framework's icon are
    rendered once the menu opens, and stay then.
  - The items (`MenuEntry`): a `MenuItem` (`label`, `description?`, `content?`, `icon?`, `shortcut?`, `detail?`, `kind?` `'action' | 'checkbox' |
    'radio'`, `checked?`, `danger?`, `disabled?`, `onSelect?`, `menu?`: its item menu), a
    `SubmenuItem` (`label`, `description?`, `content?`, `icon?`, `detail?`,
    `disabled?`, `submenu`: entries; it only opens the submenu, so it has no `onSelect`, `kind` or `checked`), or a
    `MenuSection` (`{ label?, items }`). Items next to each other without a section are one section; a line between
    sections, a section's `label` its heading (`role="group"` with `aria-labelledby`). A fixed type: a menu's
    items are written for the menu, they are not the app's data (a combo's are).
  - Built on `createMenu()` with internal rows (an item, its section): `getLabel` the label, `isDisabled`,
    `keepOpen` for checkbox and radio items (their `checked` is the app's: new items by `update({ items })`), a choice
    calls the item's `onSelect`.
  - The container: an empty element of the client, whose content the menu owns; it adds nothing outside it (in a
    React or Lit tree, the framework owns the container's parent and siblings). In it, the menu's popup (a `div`, the
    first child), then the submenus' and item menus' popups (a menu per `SubmenuItem` or `MenuItem.menu`, `parent`),
    siblings in the order they are built, never inside a popup (their keys and clicks would reach it), nested ones in
    turn. The popups are popovers in the top layer, so the container's place in the layout does not matter. New items
    build the children again; `destroy()` destroys them all and removes their popups (the container left empty).
  - The rendering, on every change, anew: an item a grid row of the mark (`menu-popup__mark`, only when an item of
    the popup is a checkbox or radio item: `data-marks`), the icon (`menu-popup__icon`, only when an item has one:
    `data-icons`, see "Icons and content"; the same element is kept when the popup renders again; an item without one keeps the
    room empty, `data-empty`), the label (cut with an
    ellipsis) and the end (`menu-popup__end`: the detail, the shortcut as `<kbd>`, or the submenu's arrow). The roles
    `menuitem`, `menuitemcheckbox`, `menuitemradio`; `aria-checked`, `aria-disabled`, `data-danger`, `data-active`;
    a submenu item `aria-haspopup="menu"` and `aria-expanded`. An item with `menu`: a ⋯ at the end
    (`menu-popup__item-menu-button`, a `span`: no button inside a menu item; its click toggles the item menu and does
    not choose the item), shown on hover, on the highlighted item, while its menu is open (`data-item-menu-open`, the
    item highlighted meanwhile) and always without hover; drawn as a mask (`itemMenuButtonIcon`, `…Color`). A pointer over an item highlights it, leaving the popup
    clears it, a click chooses it.
  - The look: `theme` (`MenuTheme`, CSS values, `<area><state><cssProperty>`; default `createMenuTheme()`), of the
    menu and its submenus: a stylesheet per theme (its `var(--param-…)` replaced, no custom properties), adopted into
    the popups' document or shadow root, scoped to `.menu-popup[data-theme='n']` (each popup gets the class and the
    theme's number, so menus with different themes share a document). The popup: border, background, shadow, `margin:
    4px` (a submenu, `right-…`: `-4px 2px`, its first item level with its parent's), `padding: 3px`, `minWidth`,
    its own `maxHeight`, scrolling (`overscroll-behavior: none`). The highlighted item shows a ring
    while the popup has the focus from the keyboard (`:focus-visible`, `itemFocusRingColor`). The danger color is the
    login's error color, the design language has none.
  - The marks of checkbox and radio items (`checkboxMark…`, `radioMark…`; `…Unchecked…` for an unchecked item, e.g. an
    empty box, `none` by default): an icon and its color, and a second layer behind it (`…SecondaryIcon`,
    `…SecondaryColor`, for a two-color icon; `none`), each a CSS image drawn as a `mask` (`::after`, the secondary
    `::before`) filled with its color; a layer whose icon is `none` gets no rule (a mask of `none` would fill the whole
    square). The defaults: a tick and a dot in the accent. The submenu's arrow: `submenuArrowIcon`,
    `submenuArrowColor`.
  - Sheets (`sheet: true`, switchable by `update({ sheet })`; the app decides when, e.g. by its own layout): every
    menu of it a sheet at the bottom of the window (`data-sheet`; `position: fixed`, not at its anchor or point), as
    wide as it, at most 85% of its height, rounded on top (`sheetBorderRadius`), room for the home indicator
    (`safe-area-inset-bottom`), rows of 44px, the page dimmed by its shadow (`sheetBackdropColor`; a popover has no
    backdrop, a pointer down there closes it), sliding up (none with reduced motion). A child sheet lies over its
    parent, which is hidden meanwhile (`data-covered`, by `submenuIndex`); its first entry is "Back to {label}" (the
    item that opened it; an arrow back, `data-back`, its own section), which closes it and puts the focus back on the
    parent. Switching builds the children again.
  - The texts (namespace `ui`; only `menuBackTo`): read on each render, no subscription to the adapter's `onChange`
    (they only show while a sheet is open).
- `update()` changes any setting live (an `undefined` field changes nothing); new items close an open submenu and clear
  a highlight past them. `destroy()` gives the elements back (the attributes, the id, the inline styles, the popover).

## The date field (decided)

- One field for every mode of the date picker (`selectionMode`, the picker's: `date` by default, `dates`,
  `dateRange`, `dateTime`, `week`, `month`, `quarter`, `year`, `time`, …; an invalid attribute is `date`, an invalid
  property throws), not a field per mode.
- Its value is the picker's text (`2026-12-04`, `2026-W49`, `2026-12-01,2026-12-14`, `14:30`), also in the form; set
  by the app, what does not fit the mode is left out (the picker's rule). `minDate`, `maxDate`: a day as text
  (`min-date="2026-01-01"`), `''` for none; an invalid attribute is none, an invalid property throws.
- A button (`part="input"`, named by the label and the value) shows the value in the adapter's locale
  (`formatDateValue`: "Dec 4, 2026", "Dec 1 – 14, 2026" by `Intl`'s `formatRange`, "Week 49, 2026", "Quarter 4,
  2026", "Dec 4, 2026, 2:30 PM"), or the placeholder; an icon at its end of what opens: a clock for `time`, a clock with a dotted stretch for
  `timeRange`, a calendar for every other mode (Bootstrap Icons', filled).
- The picker (`createDatePicker`, rendered once into the popover, `highlightCurrent`, its texts from the adapter) in
  a `popover="auto"` (`role="dialog"`, the part `popup`): a click or ArrowDown on the button opens it; Escape or a
  click outside closes it (the browser's light dismiss), the focus back on the button. Placed below the button by
  anchor positioning (an anchor name per field, inline), above it when there is no room.
- A single mode closes it on the pick, a range with its end; several values and times keep it open.
- A range mode (`…Range`) has a footer below the picker (the part `footer`, as high as its button, the small text
  size): what is picked so far on the left (the range as on the button, or its start alone while the end is still to
  come, "Dec 4, 2026 – …"; announced politely), and while something is picked a Clear button on the right
  (`clearValue`): it empties the field like the user and closes the popover.
- A field that is not `required` has a clear button once it has a value. Otherwise like the choice fields: the
  user-invalid rule (the message once the popover closes after a change, or on a submit), `valueMissing`, the custom
  validity, a form's reset back to the value the app set last, a disabled fieldset, `input` and `change` on the user's
  changes.
- `calendar`: the picker's calendar system (see "The date picker"). The button shows the value in it
  (`formatDateValue`), always, also where the locale has another calendar of its own (`ar-SA`): the field shows what
  the picker shows.
- `maxSheetCount` (`max-sheet-count`): the picker's, the most sheets side by side, 1 to 3 (as many as fit), `1` by
  default; an invalid attribute is `1`, an invalid property throws. The popover is only as wide as its content, so
  the field gives the picker's container the sheets' width (`count × 17.5em`, the picker's least width of a sheet,
  in its text size; at most the window's, less `3.4em`): the picker then shows as many as fit.
- The picker's theme from the package's (`pickerThemeOf`); its cells' radius the buttons' radius, at most `5px` (the
  default): a theme's pill buttons would make round cells.
- No more of the picker's properties (week numbers, weekends) until a field needs them.

## The checkbox and the groups (decided)

- `CheckboxElement`: like an `<input type="checkbox">`: `checked` (the property; the attribute `checked` is
  `defaultChecked`, which a form's reset restores and which changes `checked` until the user or the property did),
  `value` (`on` by default: what a checked box submits under `name`; nothing when not checked), `required` (it must
  be checked: `valueMissingCheckbox`). Its label beside the box (normal weight, the required mark after it), the
  description below the label, the message below, indented to the label. The parts `label`, `input`, `description`,
  `error`, and `text` (the label's text: a host that shows only the box hides it).
- The box shows the property `checked` also after a click that a host canceled (a table whose selection decides
  the tick): the browser puts a canceled click's input back, so the controller sets it again once the click is over.
- `indeterminate` (a property of the checkbox, no attribute, like the input's): the box shows a dash, `checked` stays
  what it is; the user's next change ends it.
- `CheckboxGroupElement` (`values`, in the options' order; `required`: at least one) and `RadioGroupElement`
  (`value`, `''` for none; `required`: one): the options only as the property `options` (`FieldOption`: `description`
  a second line, `disabled`), like the choice fields; no child elements (so no radio button element). A label above
  (the group's name, `role="group"` or `radiogroup`, the part `options`), the description, the options in a column
  (each the part `option`), the message (`valueMissingOption`). `selectedOptions`: the options of the values.
  The same options set again (equal values and texts) change nothing: the inputs and the focus stay, so a host may
  set them on every render.
- `orientation` (`OptionsOrientation`): `vertical` (the default) a column, `horizontal` a row that wraps (the labels'
  own widths, no grid); an invalid attribute is `vertical`, an invalid property throws. No columns.
- `appearance` of the radio group (`RadioGroupAppearance`, the attribute reflected): `radios` (the default) or
  `segmented`: the options as the segments of one control in the controls' frame, side by side (whatever the
  `orientation`), the chosen one in the accent, the options' descriptions not shown. The radios stay, out of sight
  (the browser's group and keys; the focus ring on the segment). An invalid attribute is `radios`, an invalid
  property throws. On the part `options` as `data-appearance` (`default` in the checkbox group, which has none).
- The radios are native inputs with one name in the group's shadow root: the browser's radio group (one tab stop, the
  arrow keys choose).
- The boxes are the design language's `.ui-checkbox` and `.ui-radio` (drawn by us); an invalid one has the danger
  border.
- Like the other fields: the user-invalid rule (the message after the focus left the field or the group, or on a
  submit), the custom validity, form-associated (a group: one entry per value under `name`; a reset back to the values
  the app set last), a disabled fieldset, `input` and `change` on the user's changes.

## React

- `bind` (`FieldBinding<V>`, every field component; not the button): a plain object of the app's form engine:
  `value`, `onChange(value)`, `onBlur()`, `name`, `label`, `error`, `required`, and the schema's limits (`min`, `max`
  for the number field, `minLength`, `maxLength` for the text field). Its value is the component's: `string` (text,
  date, radio group), `number | null` (number), `boolean` (checkbox), `readonly string[]` (checkbox group), a choice
  field `string` or `readonly string[]` (several, with `multiple`, which must match: a `tsc` error, else an `Error` on
  render). A prop given explicitly wins; the binding's `onChange` and `onBlur` are called before the props'. `error` is
  a prop too (the element's).

### The form validation (decided)

- `useFormValidation(schema, { initial?, onSubmit? })` of `/react` (`react/use-form-validation.ts`): `[form, field]`,
  `<form {...form.props}>` and `<TextField bind={field.name} />`. The form's state without a framework:
  `wrappers/form-validation.ts` (`createFormStore`, `fieldRulesOf`), so a Vue one would be small.
- The schema: Standard Schema with its JSON Schema extension, nothing else (a `tsc` error): Zod 4.2 and later (not
  `zod/mini`), ArkType 2.2 and later, Valibot by `toStandardJsonSchema()`. Their types copied
  (`wrappers/api/form-validation.ts`): no dependency; Zod is a dev dependency, for the tests and the demo. The schema
  of the first render counts.
- The JSON Schema (`input`, `draft-2020-12`), read once per schema: the fields (its leaves; a nested object's by their
  path, `address.city`, which is also the field's `name`), their start values (its `default`, else empty: `''`,
  `null`, `false`, `[]`) and their rules for the binding: a text or a number is `required` when listed and not
  nullable (a text also with a `minLength`), a boolean when it must be `true`, a list with a `minItems`; `minLength`,
  `maxLength`, `minimum` and `maximum` (not the unbounded ones of a JavaScript number). No labels from the schema.
- `field`: a `FieldBinding` per field, nested like the schema, typed by the field's value (`string`, `number | null`,
  `boolean`, `readonly T[]`); new objects every render, the same functions.
- The messages are the schema's `validate`'s, checked on every change: an empty text, and an empty number that may not
  be `null`, go to it as left out (so `optional()` accepts them). An empty required text or number says so in the
  provider's language (`valueMissing`; the provider of the `<form>`, else the page's), a list and a box the schema's.
  Shown by the user-invalid rule: after the user left a field they changed, or after a submit, then following the
  value. An issue without a field is the form's error, after a submit.
- `form`: `props` (`noValidate`, `onSubmit`, `ref`; the same object), `submitting`, `valid`, `formError`, `reset()`,
  `requestSubmit()` (a dialog's `DialogForm confirm`: `DialogFormResult`, after the messages are rendered),
  `isDirty()` (empty values alike).
- A submit: every message shown; invalid, no `onSubmit`, and the `<form>`'s first invalid field takes the focus.
  `onSubmit(values)` gets the schema's output; it may give back the server's messages (`FormSubmitResult`:
  `fieldErrors` by path, until the field changes; `formError`); a thrown error is the form's error. A second submit
  while one runs does nothing.
- Tests: `src/test/wrappers/form-validation.test.ts`, `src/test/react/use-form-validation.test.tsx`,
  `use-form-validation.browser.test.tsx` (the focus, a form dialog).

- The components are plain exports (`TextField`, `TextareaField`, `EmailField`, `PasswordField`, `NumberField`, `SelectField`, `ComboField`, `AutocompleteField`,
  `DateField`, `DatePicker`, `Checkbox`, `Switch`, `CheckboxGroup`, `RadioGroup`, `Badge`, `Heading`, `Text`, `Stack`, `Cluster`, `Flank`, `Grid`, `Center`, `Button`, `MenuButton`, `ContextMenu`, `FormLayout`, `FormSection`, `Tabs`, `Tab`, `TabPanel`, `StatusView`, `Login`, `NavTree`, `TopBar`, `Cockpit`, `AppFrame`, `PageHeader`), no
  factories. `<AppRoot i18n theme>`
  renders an internal provider element (`internal-app-root-<n>`) with them as its properties (React sets them
  before the element is connected, so the fields get them at once); a change
  applies in place, nothing remounts. A prop left out is the outer provider's (an `AppRoot`'s, or a provider
  element's around the React root); without any provider, English and the default theme. The theme is kept while its values stay the same. On the server it renders only its children.
- No React context for the adapter and the theme: the components' elements ask the provider element, like every
  element. A field in a portal outside it (`createPortal` to `body`) asks the page's provider (see "The provider").
- Each component registers one subclass of its element on its first render on the client, under the first free tag
  of `internal-text-field-<n>`. On the server it renders nothing.
- Every component of an element (not `AppRoot`, not `DataTable`) is written on one hook, `useUiElement(tagOf, props,
  options)` (internal), so it shows only what is its own:
  - The hook: the element under its tag, the provider's config, the app's `ref`, the props of every HTML element
    (below), and the server's output (`server`; nothing by default).
  - `properties`: a table of the props that become properties, each with its value for "not set", set in the table's
    order, only where changed.
  - `sync(element)`: what the table cannot say, after its properties: a value only when given (controlled), one
    property before another (the options before the values).
  - `events`: the element's events by name; the listener of the last render is called, with the element and the
    event. Only the element's own, not one that bubbles from its content (a field's `change` in a tab's panel, a nav
    tree's `navigate` in the cockpit); except `focusout`.
  - `hostProps`: more props React sets itself (a tab's `value`).
  - The component's own stays in it: a slot's wrapper (`start`, `actions`) in what it
    renders.
  - No wrapper made from an element alone (props to properties by an `in` test, like `@lit/react`'s
    `createComponent`): the components' API is React's (`onChange(value)`, `value` and `defaultValue`, `bind`), not the elements'.
- Every component of an element (also `DataTable`; not `AppRoot`) takes the props of every HTML element: React's
  `HTMLAttributes` (`title`, `tabIndex`, `data-*`, `aria-*`, every event). Its props' type is `ElementProps<E, Own>`
  (`react/api/element-props.ts`), at run time `useHostProps` (`react/host-props.ts`).
  - Its own props win: a field's `onChange(value)` and `onBlur()`. Their names are not passed on: the component takes its
    own callbacks out of what it gives the hook; of the rest only the names of HTML (`htmlAttributes`) pass, so no
    own prop reaches the element as an attribute. A test checks the names against React's types.
  - They go to the element, the host: an `aria-label` names a button (which hands it on to its inner one), not a field
    (its `label` does).
  - Attributes, never properties: React would set `title` as a property, and to the text "undefined" when the prop goes away.
    `false` is kept where it is a value (`aria-pressed`, `draggable`).
  - `autoFocus` focuses the element when it is new, like React's `<input>`.
  - Not the props of a certain HTML element, which would do nothing here: a button's `name`, `value`, `formAction`,
    `popoverTarget`. Only `form` of the button: the `id` of a form it is outside of (form association has it).
- Every field is made by `createField(name, Class, options)` (internal), on that hook:
  - Its props are those its class declares (`declarationOf`), with the declared defaults for "not set"
    (`createPropSync`): a new prop of an element needs only its type in `react/api/`. So no table of them here.
  - `valueProp` (`value`, `values`, `checked`): set last and only when given (controlled), a list compared by its
    entries; `onChange` gets it on `changeEvent`.
  - `bind`, `onChange`, `onBlur`: once, for all of them.
  - The options are what the class does not say: `defaults` (members that are no declared props: `defaultValue`,
    `defaultChecked`, a list's `options`), `onlyGiven` (`selectedOptions`, before the values; `indeterminate`, no prop
    of the component: what a script set stays), `adapt` (React's names: `autoComplete`; a choice field's `value` as
    `values`), `children` (the slot `start`).
- `SelectField` also `variant`. `SelectField`, `ComboField`, `AutocompleteField`: the common props (`name`, `label`, `description`, `placeholder`,
  `required`, `disabled`, `multiple`, `maxChips`), `values` (or `value`) set when given and different, the kind's own first
  (`options`; `load`, `minQueryLength`, `selectedOptions`), so the values find their labels; `onChange(values)` on
  `change`, `onBlur()`; `ref`.
- `NumberField`: like the text field's (`defaultValue` before `value`; `value` when given, `number | null`), with
  `min`, `max`, `step`; `onChange(value)` on every `input`.
- `DateField`: `selectionMode`, `minDate`, `maxDate`, `maxSheetCount` and the common props, then `value` (set when
  given and different: read in the mode); `onChange(value)` on `change`, `onBlur()`; `ref`.
- `Checkbox` and `Switch`: `value`, `defaultChecked`, `checked` (when given) and the common props; `onChange(checked)`.
  `CheckboxGroup`: `options`, `orientation`, `values` (when given); `onChange(values)`. `RadioGroup`: `options`,
  `orientation`, `appearance`, `value` (when given); `onChange(value)`. `onBlur()`, `ref`.
- `DataTable` and `useDataTableController()`: see "The data table", "React".
- The dialogs and the toasts: `useDialogs()` and `useToasts()`, the controllers of the app's `AppRoot` (the
  outermost one; an `AppRoot` inside it uses the same). No providers of their own, and no controller for the app to
  make: outside an `AppRoot` the hooks throw.
  ```tsx
  const dialogs = useDialogs();
  const answer = await dialogs.confirm({
    critical: true,
    content: (
      <>
        Delete <b>{board.name}</b>?
      </>
    ),
  });
  ```
  - The elements' controllers (`createDialogsController()`, `createToastsController()`), mounted in the `AppRoot`'s
    provider element, so they have its theme and texts; made with the first dialog or toast, ended with the
    `AppRoot` (open dialogs aborted, the stack removed). The same methods, handles and answers.
  - Content is anything React renders (`ReactNode`: a dialog's `title`, `subtitle`, `headerActions`, `icon`, `intro`, `content`,
    `outro`, `details`, also in `update()`; a toast's `title`, `icon`, `message` and its actions' `label`s). A text
    (or a number) is the element's own; for anything else the element gets an empty container (`display:
    contents`), which the `AppRoot` renders the content into through a portal (`react-dom`'s `createPortal`): the
    app's context reaches it, it keeps its state while the dialog is open, and a form's content is this package's
    React fields. The same place keeps its container, so an `update()` of another place leaves it alone.
  - The content of a dialog or toast goes once its container left the document (looked at twice a second, only
    while there is content): a dialog that closes still shows it.
  - Its types: the React entry's own where the content differs (`DialogContent`, `DialogViewConfig`, `DialogConfig`,
    `ConfirmDialogConfig`, `PromptDialogConfig`, `FormDialogConfig`, `ProgressDialogConfig`,
    `ProgressDialogViewConfig`, `DialogHandle`, `FormDialogHandle`, `ProgressDialogHandle`, `DialogsController`,
    `DialogScope`; `ToastContent`, `ToastAction`, `ToastOptions`, `ToastSpec`, `ToastHandle`, `ToastsController`,
    without `destroy()`; `DialogFormProps`, `DialogFormConfirm`, `DialogFormResult`), the main entry's for the rest
    (the answers, the buttons, `FormDialogData`).
  - `DialogForm` (`confirm`, `dirty`, `children`; `dialog-form.ts`): in the content of a form dialog, for a form
    that confirms its dialog itself: its state is in the content (a form engine's hook), the handle with the loop
    has the caller. It renders only its children (the dialog has the `<form>`); outside a form dialog's content it
    throws.
    ```tsx
    <DialogForm confirm={form.requestSubmit} dirty={form.isDirty}>
      <TextField bind={form.field.name} />
    </DialogForm>;
    ```
    - `confirm()` (`DialogFormConfirm`), run when the user confirms, gives a `DialogFormResult`: `{ ok: true }` (the
      dialog closes as confirmed), `{ ok: false }` (it stays, the focus on the form's first invalid field), `{ ok:
      false, error }` (it stays, with `error` as its note). The button spins meanwhile. One that throws: the dialog
      stays, the error is reported (`reportError`).
    - `dirty()`: with changes, a request to close asks first (the dialogs' discard question).
    - With one, `dialogs.form()` runs the handle's loop itself (the app does not iterate it then), the dialog's form
      has `novalidate` (the form validates itself) and `guardClose`: the React part sets both on the dialog's
      config, which the controller reads where it uses them.
  - The dialogs' config: the `AppRoot`'s prop `dialogs` (`DialogsControllerConfig` without `mountTarget`: `icons`,
    `nativeValidation`, `disableInvalidConfirm`, `optOutStore`), the outermost one's; read live, so a new value
    counts for the next dialog. The toasts' is `toasts.configure()`.
  - Tests: `src/test/react/overlays.browser.test.tsx`. Demo: the page "Dialogs" (its view "Form component": `DialogForm`),
    the page "Toasts" and the page "Menus". The menus' sheets, a theme of a menu's own, own rendering and a button
    without the chevron have no React component, so only the Web Components show them.
- `MenuButton`: `variant`, `size`, `placement`, `disabled`, `items` (a new array is a change; none: no items),
  `children` its content; `ref` the element. The React entry exports the menu's types too.
- `Button`: `type`, `variant`, `size`, `disabled` as properties, `form` as the attribute, `children` its content, `onClick` React's own (the
  click is composed); `ref` the element.
- The text field's props set the element's properties (in a layout effect, only those that changed; a prop that goes gets its
  default); `value` only when given (controlled), `defaultValue` for the start; `autoComplete` sets `autocomplete` (`'off'` when left out).
  `onChange(value)` on every `input`, `onBlur()` on `focusout`; `ref` the element. `TextField` also `clearable` and `start` (a
  `ReactNode`, rendered into the slot `start` in a `<span slot="start">`). `EmailField` and `PasswordField` have the
  same props without these two, `TextareaField` also `rows` and `maxRows`.

## Vue

`picoui/vue`: the components and hooks of React's entry, with Vue's conventions; `vue` is an optional peer.

- Plain `.ts` files (`defineComponent`, `h()`), no `.vue`: `tsc` checks them, the build needs no Vue compiler.
- Every component of an element (not `AppRoot`, not `DataTable`) is made by `createComponent(name, Class, settings)`, a
  field by `createField` (with `v-model` and `@blur`):
  - Its runtime props are those the class declares (`declarationOf`): a new prop of an element needs only its type in
    `vue/api/elements.ts`. The settings are what the class does not say (`models`, `events`, the slots).
  - The props' names are those of the markup (the attribute's, so `readonly`, `minlength`, `maxlength`, `autocomplete`),
    not the properties' (`readOnly`): in a template, a `readonly` that is no prop would be lost without an error.
  - Everything that is no prop (`class`, `id`, `@click`, `@change`) goes to the element, by Vue's fallthrough. The
    component's `$el` is the element.
  - The props are set before the element is in the page (`onVnodeBeforeMount`), then with each render
    (`onVnodeBeforeUpdate`).
  - No proxy of Vue's reaches an element: a reactive list or object is copied (`plain`), each prop in a `computed` of
    its own. So a change in place (`options.push(…)`) arrives, and a list that did not change stays the same.
  - An event counts only when it is the element's own, not one that bubbles from its content (a field's `change` in a
    tab's panel, a nav tree's `navigate` in the cockpit); except `focusout`.
- `v-model` on every field: `string`, `number | null`, `boolean`, `string[]` (the checkbox group); a choice field
  `string` (`''` for none), with `multiple` `string[]` (the types know which). Left out, the field keeps the user's
  value. On `input` for text and numbers, else on `change`. `Tabs`, `DatePicker`: `v-model`; `TreeView`: `v-model:selected`,
  `v-model:expanded`.
- `@blur` (on `focusout`): the focus left the field or the group.
- `@navigate`, `@back`, `@forward`, `@close`, `@action` get plain values (`(id, href)`), like React's `onNavigate`. They
  are props, not `emits`: the component knows whether there is a listener, and only then cancels the browser's own way.
- No `bind` (Vue has `v-bind="…"`) and no `defaultValue`.
- The slots are Vue's: each in a `<span slot>`, a row's (`actions`, `badges`, `end`) with `display: contents`.
- `VueContent`, what a dialog, a toast, a cell or a crumb takes: a text (the element's own), a component, a function that
  renders, a node of `h()`, a DOM node. A function is rendered by a component of its own (`RenderContent`), so the
  reactive state it reads renders only this place again.
- `AppRoot`: `i18n` (the adapter itself, also out of a `ref`), `theme`, `dialogs`. The outermost one has the dialogs and
  the toasts, whose content it renders through `<Teleport>`.
- `useDataTableController(options)`: the options, or a function (or a ref) of them, watched: the parts that are another
  value replace the table's, at once (`flush: 'sync'`), so a `reload()` right after a change loads from the new source.
  Cells, details and groups are rendered as functions: called once by the table (a text is its own), again by Vue.
- `DataTable`'s slots `cell-<key>` (`{ row }`) render a column's cells, in place of its `render`. The component tells the
  controller which it has (internal, `cellSlotSetters`), so the hook needs not know them. The details, the groups, the
  filters and the editors are functions only.
- Tests: `src/test/vue/`. Demo: every component's page with Vue as the stack (see "Pages written in Markdown").

## Stack

- TypeScript (strict), Vite (library mode), vanilla DOM, no runtime dependencies (Temporal for the date picker: Node 26
  or newer for its server rendering, `engines`); React an optional peer (`react` and `react-dom`: `/react`;
  `react-dom` for the portals of the dialogs' and toasts' content), Vue one too (`vue`: `/vue`).
- Tests: Vitest; jsdom (`npm test`; `setup.ts` stubs `setFormValue` and `setValidity`: jsdom has no form association)
  and Chromium (`npm run test:browser`, `*.browser.test.ts`: the form's data, submit, reset, a disabled fieldset), and
  plain Node (`*.server.test.ts`: what needs no DOM); `npm test` runs `jsdom` and `server`.
- `npm run loc`: the lines of code per part (`scripts/loc.ts`, with `sloc`: tests, demo, each field's folder, the
  provider, the registered entries, React, Vue; the library with and without those two), and a second table per component (its folder of `src/main/components/`; the
  parts inside `shared/` on their own); `npm run loc:files`: per file. The
  script is checked by `tsconfig.scripts.json` (`npm run typecheck`).
- `npm run elements` (`scripts/elements.ts`): the reference of the elements built on the component library
  (`shared/component.ts`), from what their classes declare: `.generated/elements/custom-elements.json` (their Custom
  Elements Manifest) and `elements.md` (a table each of an element's properties, slots, parts and events).
  - It loads the entry `picoui/all` in a DOM of jsdom (through Vite, without the package's config) and notes
    every tag it defines; an element that is no component is left out.
  - A prop's type there is its TypeScript type (`readonly MenuEntry[]`, `"horizontal" | "vertical"`), read with the
    compiler's API (`typescript/sync`; `elementTypes`): the type the tag has in `HTMLElementTagNameMap`, in the
    program of the entry. So an element built on the component library declares its tag there, like every element.
    An event's type likewise (`CustomEvent<PanelToggleDetail>`): the one its typed `addEventListener` gives a
    listener. A tag, a prop or an event without a type ends the command with an error.
  - An alias's type has what it stands for beside its name (`type: { text: 'ButtonVariant', resolved: "'danger' |
    …" }`), and a class `formAssociated: true` (not of the manifest's schema): the API side of the demo shows both.
  - `react.json`: the React components of the entry `picoui/react` (`reactComponents`): its exported
    functions and constants with a capital name whose first parameter's type is named `…Props`; per component its
    TSDoc and its props (the declared type, from the prop's declaration: no `| undefined` of an optional one, an
    alias kept; whether it is optional; its TSDoc).
  - `vue.json`: the Vue components of the entry `picoui/vue` (`vueComponents`), likewise, from the types of
    their props, events and slots.
  - The script has no relative import and runs only as the command (`import.meta.main`), so its test imports its
    functions: `src/test/scripts/elements.test.ts` (`elementsManifest`, `elementsMarkdown`, `elementTypes`).
- `npm run examples` (`scripts/examples.ts`): the demo's pages written in Markdown, made into modules
  (`.generated/examples/`), see "Pages written in Markdown". Run before `npm run dev`, `typecheck` (so `build`) and
  `test:browser`. `marked` (a dev dependency) renders the Markdown there, in Node, never in the browser.
- `vite.config.ts` resolves with the condition `source` (like `tsconfig.json`): the package's own name
  (`picoui/react`, in the examples) is its source, not `dist/`, so no element exists twice.
- `.npmrc`, `.editorconfig`, dprint (`dprint.json`) as in the other packages. License: MIT.

## Demo

- `src/demo/ui-demo.ts` (`UiDemo`, a light DOM element, exported and not registered; `main.ts` registers it as
  `<ui-demo>`, the page's only content): this package's cockpit around a page per component, in the page's
  `<ui-app-root>` with the demo's adapter, as high as the window.
  - `<ui-cockpit nav="top" start-page>`, with the default logo: its items
    are the pages, in five groups (an entry with a menu each); the start page shows them as cards (an item's
    `description`). Each has an icon (`page-icons.ts`: `PAGE_ICONS`, the demo's own line icons, by the page's id), and so has
    each group (`GROUP_ICONS`, by its name: the cockpit's `groups`).
    - "Fields", "Data", "App frame" and "Overlays": a page per component or per family of them (`COMPONENT_PAGES`),
      each written in Markdown (see "Pages written in Markdown").
    - "Demo apps": the whole apps of the packages beside this one (`demo-apps.ts`); without any, the group is not there.
      - Each such package has a file `demo-apps.ts` that exports its apps as `demoApps` (the type: `DemoApp`). Vite finds
        the files (`import.meta.glob('../../../*/demo-apps.ts')`), so this package names none and depends on none.
        ```ts
        const demoApps = [{ id: 'board-manager', title: 'Board manager', description: '…', icon: 'url(…)', load }];
        ```
      - `load()` gives the app's custom element class, when its page is opened; registered as `<ui-<id>-demo>`.
      - An app's page is only its element (no sides, no navigation of the page), and the hash after its id is the app's
        own (`#board-manager/boards/b1`): the page neither chooses from it nor changes it.
  - The router is the demo's: the cockpit's `navigate` (only its own: the examples inside fire it too, and it bubbles)
    is canceled and the hash set (`pushState`); the hash's first segment is the page (`#inputs`; none: the start
    page), which sets `active`.
  - A page (`demo-page.ts`: `createDemoPage()`, a `<section>` in the cockpit's default slot, as high as the
    content) is made when it is shown first, and stays, hidden: what was typed on it is still there after a visit
    elsewhere.
    - Its navigation at its start edge: a sidebar as high as the page (this package's nav tree, the page's title in
      its slot `top`); beside it the page's two sides, "Examples" and "API" (the reference), of which one shows and
      scrolls, each of the demo's stack. In a narrow window the navigation above them.
  - The start page: the demo's home (`src/demo/home/home.ts`, `createHome()`), in the cockpit's slot `start-page`:
    this package's app frame (a home icon in place of a title, no breadcrumb) with a module per part: "Introduction" (`home/home.overview.md`: a text
    like a page's overview, its title the project's name and what it is) and "Components" (every page as a card, by its group, with a filter;
    made by the demo, not the cockpit's cards). The first module's hash is the demo's own, another's `#home/<module>`
    (`#home/components`); the brand leads to the first.
    - The overview, a third side that a page may have: what the component is for, the same for every stack.
      - A page has one when there is a file `<page>.overview.md` beside its Markdown
        (`src/demo/date-picker/date-picker.overview.md`): text and live demos, no examples. `npm run examples`
        writes its HTML and its demos into `pages.ts` (`pageOverviews`).
      - Every component's overview shows the component, before its first section: a live demo, or a playground
        where a demo of markup is not enough (the date picker's). A test checks it.
      - Its sections, each a `##`, in this order; one that has nothing to say is left out:
        - The title and a lead: what it is, one paragraph.
        - The live demo (no heading): the component as a newcomer should first see it, with a few of its variants.
        - "Playground": one larger demo, without its source (see below).
        - "When to use": a few cases, then "When not:" with what to use instead, linked.
        - "Features": a bullet per capability, each linked to its example (`#date-picker/limits`).
        - What is special about it, under its own name (the date picker's "Value").
        - "Keyboard": a table of the keys and what they do.
        - "Good to know": only what surprises.
      - The playground: a file `overview.ts` in the page's folder (`src/demo/<page>/overview.ts`, found by
        `import.meta.glob`) exports it as `PageOverview`, a light DOM custom element, not registered; loaded when
        the page is opened, registered as `<ui-<page>-overview>`, and shown where the text has the line
        `<!-- playground -->` (outside the text's width). What it needs more is in a folder `overview/` beside it.
        Written once, on the custom elements.
      - A live demo: a code block ` ```html live ` in the text, with a ` ```ts live ` one right after it for an
        element that takes data or has events (the markup's script, as an example's: its `document` is the demo's
        place, a relative import is one beside the `.md` file). It runs in an example's frame at its place
        (`runOverviewDemos()` of `react/example-page.tsx`), without its source: that is what the examples are for.
        Written once, on the custom elements: the stack switch changes the examples and the API, not the overview.
        A script becomes a module, `.generated/examples/<page>/overview.demo-<n>.setup.ts`, which `tsc` checks.
      - The side the page opens with, and the first of its navigation: a folder "Overview" of its sections (its
        `##` headings, which a choice scrolls to), an item with fewer than two. The page's own hash is the
        overview's (`#date-picker`), a section's has `overview` before it (`#date-picker/overview/keyboard`), and
        the examples always have a segment (`#date-picker/date`).
      - The date picker's (`src/demo/date-picker/overview.ts`): a playground of the date picker core itself
        (`shared/date-picker/`), with a control per property and one for the calendar system, this package's fields; its min. and max. date are
        fields that open that picker in a popover (`overview/popup-date-field.ts`); the German texts of
        `locales/de.json` through an adapter of its own (`overview/i18n.ts`), whose locale the page chooses; its
        theme the demo's (the provider's, through `pickerThemeOf`; no theme control of its own), another theme a new
        picker with the value of the one before.
    - The stack (`stack.ts`: `currentStack()`, `chooseStack()`, `onStackChange()`): "Web Components" (the elements
      of `picoui/all`), "React" (the React components) or "Vue" (the Vue components), for every page at once:
      the examples and the reference of that stack. Chosen in the cockpit's top bar (its slot `end`: this package's radio group, segmented;
      shown with a component's page, not on the start page or an app's page); in the URL's query (`?stack=react`, `?stack=vue`, none
      for the custom elements: a link opens with it; replaced, no entry of the history). Another stack shows the same
      side at the same part, at its first one when it has no such part.
    - Each side has its icon, on its folder or its item (`CONTENT_ICONS`): the examples' by the stack, angle brackets,
      React's or Vue's logo (Remix Icon's, Apache License 2.0); the reference an open book.
    - The API side (`api/api-reference.ts`, `ApiReference`, `<ui-api-reference page="…">`): generated from what the
      page's elements declare (the manifest of `npm run elements`, imported as JSON; `api/elements.ts`: the page's
      tags, `pageElements`, and an element's entry, `elementApi`). Per element a card (its tag, a heading on a page of
      several; its badges: "Form-associated" and its counts; its description), then a plain table each (`<table>`
      in a rounded frame, the header row sticky; a section heading with an icon of its kind and its count;
      `api-reference.css`, on the design language's tokens and tints mixed from them) of its
      properties (the attribute, "reflected", the type with what an alias stands for below it, the
      default), events (their types), slots and parts; empty ones left out. An alias of literals shows a chip per value.
      With React as the stack, the page's React components (`api/elements.ts`: `pageComponents`, each with its element's tag;
      `componentApi`), a card each ("React", the number of its props; `ref` and "the props of every HTML
      element" in one line, "Also: …") with a table of its props (named by its props' type, `ButtonProps`; "required" for one that is
      not optional); a prop without TSDoc takes the description of its element's property of the same name. A
      type's long expansion (`ReactNode`'s) is left out. Several cards: each name a heading.
      With Vue, likewise its Vue components: the props as a template writes them, a `v-model` (`v-model:selected`)
      among them, then the events and the slots in a table each.
      Only the stack's reference is in the DOM, so the page's navigation lists its headings.
      The page's elements that declare nothing are named below the elements' reference, in a dashed box ("No
      reference yet"); none declaring anything, no element on the page, or no component of the stack with a reference:
      a status view.
      Read from the generated `custom-elements.json`, `react.json` and `vue.json`: `npm run dev`, `typecheck` (so `build`) and
      `test:browser` run `npm run elements` first. Tested in the browser
      (`src/test/demo/api-reference.browser.test.ts`).
    - A side with parts is a folder of the navigation, its parts the folder's items; a side without parts an item
      (beside a side with parts: a folder of one item, since the tree shows items without a folder first: the
      API's "Reference", the examples' "Examples"; an overview without parts stays an item).
    - A side's parts, read from its content (again whenever it changes: a React side renders later): its views
      (elements with `data-view`, named by `data-label`: one shows at a time; the examples), else its
      sections (its headings, `.ui-heading` or a text's `h2`, which a choice scrolls to; fewer than two: no
      parts; the reference, the overview). The active item is the chosen one: it does not follow the scrolling.
    - A component's page: its examples of each stack (`<ui-example-page>`); without React and Vue
      examples a status view as theirs ("No React component yet").
  - The pages made are the cockpit's open items (`open`): a task each in its taskbar. Its `close` removes the page
    (its React roots and Vue apps unmounted), so what was typed on it is gone; closing the shown one shows the one
    used before it, after the last one the start page.
  - The hash's next segments are what is chosen on the page: `api` for that side, then the side's part; the first of
    each is left out (`#inputs`, `#inputs/textarea`, `#buttons/api`, `#data-table/groups`); the stack is the query's. A choice in
    a page's navigation is a new entry of the history; back, forward and a load choose from the hash; a choice in
    the cockpit keeps what the page had.
  - The settings, in the menu of a cockpit's action (a gear; `actions`), a section of radio items each (new
    items for each choice): the color scheme (`data-scheme`) and the theme (Default, Fluent UI style, Mantine style) with the fields' messages (below the field, in the flow:
    `errorPlacement`): the page's `<ui-app-root>`, so every page of the demo, the
    dialogs and the toasts change in place. The React roots' `AppRoot`s have no props: they take the theme from the page's
    provider. Before the gear an action of its own, "Accent color" (a
    palette; its menu ten colors as radio items, violet at the start): `data-accent` on `<html>`, for which `demo.css` sets the design language's `--ui-color-accent` (lighter
    on a dark ground); the default theme reads that token, so no new theme.
  - Both menus' choices are kept across visits in `localStorage` (`picoui-demo-settings`, one JSON object), applied
    before the cockpit's first render; a missing or unknown value is the setting's start. Not in the URL, unlike the
    stack: they are the user's preferences, not part of a link.
  - No user in its bar: the demo has no sign in.
- The themes "Fluent UI style" and "Mantine style" are the package's (`createFluentTheme()`, `createMantineTheme()`), here with
  their fallbacks. `ui-demo.ts` (`applyTheme`) gives the design language's tokens on `<html>` the theme's values, so the
  demo's frame and the elements have one source; with the default theme none is set (it reads the tokens itself). `themes.css`
  has only the page's font, by `data-theme`. Choosing a theme also chooses its accent (Fluent UI and Mantine: "Blue", there
  their own one), which the accent menu may change then.
- The language: the demo is English, without a switch. A page whose component has texts or formats of its own has a last example
  "In another language" (one per page; the date picker's before "Theme"): an app root of its own, always German.
- `i18n.ts`: `germanI18n`, the adapter of those examples, with the messages of `locales/` (its few lines render only the
  syntax they use; an app has its i18n library). `icons.ts` (`icons`,
  `icon()`): the line icons that the frame and the examples share.
- `demo.css`: only the demo's frame. `ui/ui.css`: the design language's tokens, and the few blocks the frame uses.
- `npm run dev` inside the package, or in the repository's root.

### Pages written in Markdown

The examples of every component's page as one file, `src/demo/<component>/<page>.md` (its name is the page's id; the
field pages, the buttons, the tabs and the form layout: `src/demo/fields/`): the text, and small named examples of the
three stacks beside each other.

- An example shows one thing, with as little else as it needs; it has no settings to switch, another setting is another
  example. The stacks show the same content, with the same names, values and results.
- The controls in an example are this package's elements (`<ui-button>`, `<ui-select-field>`), never native ones, except
  the triggers of a menu with own rendering (elements of the client).
- `# …` is the page's title, the introduction below it. Each `## …` starts a view: an item of the page's navigation,
  one shown at a time, the title and the introduction above each. Two views of one name are an error.
- An example: a code block ` ```html example `, then ` ```tsx example ` and ` ```vue example ` (without
  `example` a block is only shown). The page runs the one of the demo's stack and shows its source
  below it by a button ("Show code"), closed at first, per example; a long one scrolls (at most `30rem` high). One
  without the others ends the command with an error.
  - The `tsx` block: its imports (`picoui/react`), then one JSX expression (the script makes it a component;
    the semicolon dprint puts after it is not shown), or a `function Example()`.
  - The `vue` block: a single-file component (`<script setup lang="ts">`, `<template>`), as an app writes it.
    - A further component of it (a dialog's content, a form): a block of its own before it, with its file's name
      (` ```vue example person-fields.vue `), imported as `./person-fields.vue` and shown first.
    - An element the app registered itself (`<app-…>`) needs the plugin's `isCustomElement` (`vite.config.ts`).
    - `tsc` does not read `.vue` files (`vue/vue-files.d.ts`): nothing checks their types, the browser test runs them.
  - An element that takes data or has events: a ` ```ts example ` block after the `html` one, the markup's script. It runs
    with `document` as the place of its own markup (`querySelector`, `querySelectorAll`; `createElement` is the
    page's), so the source is an app's and still finds its own elements on a page of several examples. It imports the elements it uses
    (`picoui/tree-view`), which also gives their types.
  - What has no component is marked ` ```html example only `: React and Vue have no such view. What has no markup is
    marked ` ```tsx example only `, with its `vue` block; without one, it is React's only (`useFormValidation`): with
    Vue chosen, its view is not there, like a view of the markup only with React or Vue.
  - DOM nodes for a property (a dialog's content): a `<template>` in the markup, cloned by the script.
  - A React or Vue example with an `AppRoot` of its own (for its `dialogs`) gets none around it.
  - A relative import (`./data.js`) is one beside the `.md` file. Data goes there when it is long or in several
    examples; the first example has its data inline, so the source shows its shape. A made-up server is `server.ts`.
  - What an example needs of the app's own look is a class named in its source (`app-…`), styled in
    `example-page.css`: nothing styled that the source does not show.
- The texts are shared by the stacks: they name what both have (`badges`), not a slot or a prop.
- `scripts/examples.ts` writes `pages.ts` (`examplePages`: the texts as HTML, the sources), a `.tsx` file per React
  example, a `.setup.ts` file per script (`tsc` checks both) and a `.vue` file per Vue component. Their types: `src/demo/example-block.ts`. While `npm run dev` runs, a plugin of `vite.config.ts` does it again for a changed
  `.md` file.
- The sources and the text's code blocks have their syntax highlighted there too (`highlight()`: Shiki, a dev
  dependency; the themes `github-light` and `github-dark` by `light-dark()`, so they follow the color scheme): the
  browser gets HTML, no highlighter.
- `src/demo/react/example-page.tsx` (`ExamplePage`, `<ui-example-page page="…" stack="…">`): the page; a React root or a Vue app
  (`src/demo/vue/mount-vue-example.ts`) per example, inside an `AppRoot` without props. `hasExamples(page, stack)`: whether a page has any of
  that stack.
- Tests: `src/test/scripts/examples.test.ts`, `src/test/demo/example-page.browser.test.ts` (every example of every
  page runs in all three stacks, the Vue ones without a warning of Vue's; every page's overview shows its component).
- `@vitejs/plugin-vue` is for the demo and the tests only: the library has no `.vue` file.

## The dialogs (decided)

Dialogs as promises of their answers: `createDialogsController()`, in this package's theme, texts
and elements.

- Use:
  ```ts
  const dialogs = createDialogsController();

  const answer = await dialogs.confirm({ critical: true, content: 'Delete the project?', buttons: { confirm: 'Delete' } });

  if (!answer.canceled) { … }
  ```
- The controller (`DialogsController`): `info`, `success`, `warn`, `error` (messages), `confirm`, `decide`
  (questions), `prompt` (one text: a form dialog with a text field of this package, `internal-dialogs-text-field-<n>`,
  as wide as the dialog, focused and its text selected; `label`, `value`, `placeholder`, `required`, `maxLength`; the answer's `value` the
  text; other fields or a check of the text: `form`), `form` (its content in a `<form>`; the answer's `data` a `FormDialogData`; `for await` its handle to
  accept or reject each submit, `reject(message)` keeps it open with a note, `reject()` without one; `ask()`, `askDiscard()`, `guardClose`,
  `createAnother`, `validate`, `disableInvalidConfirm`), `progress` (`update`, `signal`, `using`), `scope()` (several
  dialogs on one modal surface), `abortAll()`, `optIn(key)`. A dialog never rejects: canceled and aborted are answers.
- Its config (`DialogsControllerConfig`, all optional): `mountTarget`, `icons` (the header icons: on by default, the
  built-in one of each type, which messages and questions have, forms and progress dialogs not; `false` for none, a
  function per type; a dialog's `icon` wins), `nativeValidation`,
  `disableInvalidConfirm`, `optOutStore` ("Don't ask again", `optOutKey`). No theme, no adapter, no texts in it.
- The theme and the texts are the provider's the dialog is mounted in, like every element here: the dialog element
  asks it (`UiConfigLink`), and follows its changes in place (the stylesheet, the dialog on screen rendered
  again; its content and what is typed stay).
  - Mounted where `mountTarget()` says, else in the page's provider (the first provider element in the document that
    is in no other and is not hidden), else in `document.body` (English, the default theme). Read each time a scope's
    first dialog opens.
  - The look from the package's theme (`UiTheme`), no tokens of its own: the surface `backgroundColor` with
    `popupBorderRadius` and the text color, the note and the details on the theme's colors, the progress bar and the
    spinner in the accent. The widths are fixed (`30em`, `48em`, `56em`). A dialog with details is at least `28em` wide (else `22em`). A progress dialog is at least `26em` wide, and its
    status has its line also while empty (no growing with the first status).
  - The texts: the keys `dialog…` of the namespace `ui` (`dialogButtonOk`, `dialogTitleConfirm`,
    `dialogLabelClose`, …).
- Its controls are this package's elements under internal tags (`internal-dialogs-button-<n>`,
  `internal-dialogs-checkbox-<n>`; the dialog itself `internal-dialogs-dialog-<n>`): the action buttons (`primary`,
  `secondary`, `danger`; an own button also `link`, a tertiary action), the close and maximize buttons (`subtle`),
  the footer's checkbox (the opt-out, "Create another"). The dialog adds only a button's spinner (`data-loading`)
  and, for an invalid form's Confirm, `aria-disabled`.
- The footer's line: the checkbox at its start, then the link buttons, the other buttons at its end (Cancel, the
  own ones, No, the primary one last). So a tertiary action never stands between the answers.
  A link button has the other buttons' padding (their height, room to click) but not their least width.
  Between the link buttons and the others at least `2em` (the buttons' own gap is `0.4em`); a dialog with a link
  button is at most `29em` wide (else `26em`), so four buttons fit with it.
- No replacing of its parts (no render overrides) and no wrapper around the content: an app styles through the
  provider's theme, and puts what it wants into the content.
- Content (`DialogContent`: a string or a node; `title`, `subtitle`, `headerActions`, `icon`, `intro`, `content`,
  `outro`, `details`): rendered into the dialog element's light DOM, a wrapper per slot, so the app's CSS reaches it and its
  fields belong to the dialog's `<form>` (form association does not cross a shadow root). The same node again is left
  alone (`update()` keeps what the user typed).
- A drawer's content is at least as high as the body's free room (like a maximized dialog's), so it can put a
  row of its own at the bottom, above the buttons; longer content scrolls the body.
- A drawer's buttons have as much room below them as its title has above it (`1.25em`): the drawer ends at the
  window's edge.
- The header's own buttons (close, maximize): this package's subtle button as it is, with only its icon (as wide
  as high, the buttons' radius), so they look like an app's subtle buttons beside them (`headerActions`).
  Between the two, while both are there, a short vertical line.
- `headerActions`: the app's own controls at the end of the header, before the close button (small secondary
  actions of the content: clear, refresh, help), in a row; any dialog type, also by `update()`. No room without
  any, and not shown while the dialog asks a question (like the close button). Tested in
  `options.browser.test.ts`; the demo's "Header actions".
- Layout of `src/main/components/dialogs/`: `controller/` (the controller, the buttons of each kind, the form's
  flow and its attempts), `element/` (the dialog element with its stylesheet, icons and scroll lock; `mount.ts`: a
  scope's element in the page), `renderer.ts` (a spec into the element), `spec.ts` and `view.ts` (what the controller
  hands the element, internal), `form-data.ts` (`FormDialogData`), `texts.ts`, `dom.ts`. The API types:
  `src/main/api/dialogs/` (`dialog.ts`, `content.ts`).
- Its code keeps the long comments of where it comes from: they explain the timing of the animations, the focus and
  the form flow.
- Tests: `src/test/components/dialogs/` in the browser (`*.browser.test.ts`: a modal `<dialog>`, the animations, the
  form's validity), `form-data.test.ts` in jsdom. Demo: the page "Dialogs" (`src/demo/dialogs/dialogs.md`,
  see "Pages written in Markdown"; its made-up server `server.ts`).

## The toasts (decided)

Toasts: `createToastsController()`, in this package's theme, texts and elements.

- Use:
  ```ts
  const toasts = createToastsController();

  toasts.success('Saved');
  toasts.info({ message: 'The message was archived.', actions: [{ label: 'Undo', onClick: restore }] });
  ```
- The controller (`ToastsController`): `info`, `success`, `warn`, `error`, `loading` (a text, or `ToastOptions`:
  `message`, `title`, `icon`, `duration`, `actions`, `dismissible`), each gives a handle (`dismiss()`, `set()`: the
  toast replaced, e.g. a loading one by its result); `promise(promise, { loading, success, error })`; `dismissAll()`,
  `configure(config)` (replaces the config, also for the toasts on screen), `destroy()`.
- Its config (`ToastsControllerConfig`, all optional): `mountTarget`, `placement` (six, `bottom-end` by default),
  `size`, `appearance` (`light`, `dark`, `solid`; one, or per type), `stacked`, `maxVisible` with `overflow`
  (`evict`, `queue`), `autoTitles`, `autoIcons` (on by default). No theme, no adapter, no texts in it.
- The theme and the texts are the provider's the stack is mounted in, like every element here: the stack asks it
  (`UiConfigLink`, connected with the first toast), and follows its changes in place.
  - Mounted where `mountTarget()` says, else in the page's provider, else in `document.body` (the dialogs' rule);
    read once, with the first toast.
  - The look from the package's theme (`toastThemeOf`, one per theme): the card in the fields' colors with
    `popupBorderRadius`, the message muted, the error in `dangerColor`. Its own, as the theme has no keys for them:
    the colors of info, success and warning (the design language's status colors), the shadow (tighter than the
    popups': the cards lie close), the dark and the solid card.
  - The texts: the keys `toast…` of the namespace `ui` (`toastDismiss`, and the types' words `toastInfo`, …:
    the automatic titles and the names for screen readers).
- A toast's actions are this package's button as a link (`internal-toasts-button-<n>`), in the type's color; the
  toast itself `internal-toasts-toast-<n>`. Content (`ToastContent`: a string or a node) in the toast's light DOM.
- The behavior: the countdown ring (paused while hovered, focused, or the tab hidden), Escape
  (not one a dialog handled), swipe to dismiss (touch and pen), two live regions that announce the toasts, the
  stacked pile.
- Files of `src/main/components/toasts/`: `controller.ts`, `element.ts` (the toast element and its stylesheet),
  `styles.ts` (the stack's), `renderer.ts` (the views into the stack), `spec.ts` (a toast's view, internal),
  `toast-theme.ts`, `placement.ts`, `view.ts`, `icons.ts`, `icon-shapes.ts`, `texts.ts`, `css.ts`. The API types:
  `src/main/api/toasts/toast.ts`.
- Tests: `src/test/components/toasts/toasts.browser.test.ts` (the Web Animations API and real focus). Demo: the page
  "Toasts" (`src/demo/toasts/toasts.md`, see "Pages written in Markdown").

## The data table (decided)

A data table without React: `DataTableElement` with a controller (`createDataTableController()`), and its React component (`DataTable`, see "React" below). Used by the upload
manager, its tests and its demo so far.

- Use:
  ```ts
  const controller = createDataTableController<User>({ source, columns, filters, actions });

  table.controller = controller; // <ui-data-table searchable striped page-size="50">
  ```
- Two parts, by what they hold:
  - The controller's options: what the table is about (typed by the row): `source`, `rowKey`, `columns`, `labels`,
    `filters`, `actions`, `renderDetail`, `groupBy`, `renderGroup`, `reorder`, `saveRow`, `createRow`, `editFields`,
    `defaultSort`, `defaultFilters`, `title`, `subtitle`, `empty`. Fixed for a controller's life: another table is
    another controller.
  - The element's attributes and properties: how it looks, the same for any rows: `density`, `layout` (`auto`: cards
    below 576 px of its own width; `table`, `cards`), `footer`, `pager-position`, `striped`, `searchable`,
    `reloadable`, `show-total`, `selectable-groups`, `row-action-look`, `selection-appearance`, `page-size` (25; a
    `RangeError` for no positive integer), and the properties `pageSizeOptions`, `savedFilters`, `controller`.
- The controller (`TableController<Row>`): `reload()`, `getSelectedRows()`, `clearRowSelection()`, `editRow(row)`,
  `addRow(template)`, `onSelectionChange(listener)`. Only what `createDataTableController()` made is one (else a
  `TypeError`), and it serves one element (else an `Error`). The element's `controller` is an `AnyTableController`
  (what needs no row type), so a controller of any row type is set without a cast.
  - `update(options)`: other parts for the table (columns, actions, filters, the source, …; not `rowKey`,
    `defaultSort`, `defaultFilters`), an `undefined` one changes nothing. Nothing is reset or loaded again (the page,
    the sort, the selection, the hidden columns, the filters stay); only a filter that is no longer defined goes, with
    a load. A new `source` is asked from the next load on: `reload()` for its rows.
- The table lives while the element is connected and has a controller: it loads then, and again when put back; without
  a controller the element is empty.
- A failed load shows in place of the rows (never the rows of the load before: they are another query's): a fixed
  text and "Try again", which loads again. The error itself is the developer's: logged (`console.error`), not shown.
- Shadow DOM: the table's own parts are in its shadow root, with its stylesheet (one per theme, every rule nested in
  the table's root, `.data-table`; BEM, `data-table__…`, state as `data-*`). The page's CSS does not reach them; the
  host is a block.
- The app's nodes stay in the light DOM, so the app's CSS reaches them: each is in a carrier (a `<span slot>` child
  of the host, without a box: `display: contents`), assigned to a slot at its place in the shadow tree
  (`content-<id>`, an id per node). A text needs no slot: it is the place's own.
  - A render builds the view first, removes the carriers of nodes no longer placed, then changes the tree, then adds
    the new carriers in one step: a slot that goes while its carrier is still there makes the browser assign the
    slots again each time (a page of 500 rows with three rendered columns: twice the time). Measured by
    `slots.browser.test.ts` with 3 and 20 rendered columns: such a page changes as fast as one of texts.
  - A place with a label (an own filter's, an own editor's): the label comes along in the carrier, hidden, with the
    id the node refers to (`aria-labelledby`): ids do not reach into a shadow root.
  - The listeners are on the shadow root and read the event's path (`composedPath()`, `view/event-path.ts`): a click
    in the app's content is found in its cell and row.
- The theme and the adapter from the nearest `<ui-app-root>`, like every element here; the theme is the
  package's (`UiTheme`): the table has no tokens of its own. Its texts: the keys `table…` of the namespace
  `ui`.
- Its controls are this package's elements, registered under internal tags (`internal-data-table-button-<n>`, …;
  `controls.ts`): buttons, menu buttons (the actions' menus, the columns, the page size, the saved filters), the
  context menu element around the rows, checkboxes (the selection), the fields (the search, the filters, the
  editors), the radio group (a boolean filter). No control of its own where one exists here. An icon-only button is
  named by `aria-label`; a field without a visible label has its `label`, hidden (`::part(label)`).
- Content of the app (`TableContent`: a string or a node): a column's `render`, `renderDetail`, `renderGroup`, an own
  filter or editor. A node is kept per row and stays in its carrier from render to render (cells and details until
  the next load; a filter's or editor's control while its value's revision stays), so it keeps its state and focus.
- The built-in filters (`textFilter()`, `selectFilter()`, `autocompleteFilter()`, `dateRangeFilter()`,
  `numberRangeFilter()`, `booleanFilter()`) and editors (`textColumnEditor()`, `selectColumnEditor()`,
  `dateColumnEditor()`) are opaque values the table renders with its fields; an app's own is a function that returns
  its control.
  - A text filter's match modes (`matchModes`: contains, starts with, ends with): this package's select field,
    `subtle`, in the text field's slot `start`, as high as the frame with a line after it. No native control in the
    table. The first focus of the filter is the text, not the select.
- Only the filter drawer (no filter view): the draft counts on Apply (Enter in a text input too); the applied filters
  as pills. Saved filters: the element's `savedFilters` (`items`, `save`, `remove`, `setShared`, `sharing`), the app's
  data; no store or hook here.
  - Part of the table, not a popup: at its end edge and as high as it, with only a line and a soft shadow on its
    start side. It covers the toolbar's bar and the pills too (the element measures how far it reaches up, after each
    render and on a resize), so its header is on the bar's line.
  - The filters as a grid: each label beside its control, in a column as wide as the widest label, with a dot while
    the filter is set in the draft. The drawer shows the labels; a built-in field's own label is hidden, an app's own
    control is named by the drawer's (`labelledBy`). Only the filters scroll.
  - Two columns of filters (the drawer wider) when one column would scroll: measured once when it opens, never
    switched while open; one column in a drawer narrower than 40em (a container query).
  - It opens uncovered from the end edge (a `clip-path`, with a fade) and closes the same way played back: closed, it
    stays for 250 ms (`data-closing`, inert, no longer `[data-filter-drawer]`), then is removed. None with reduced
    motion.
  - Escape closes it, also while the focus is elsewhere on the page (not a popup's Escape). A press outside closes
    only an unchanged one, and that click does nothing else (no row is selected by it).
  - While the filters are open, the toolbar and the rows are gray (a CSS `filter`, with a transition; none with
    reduced motion).
  - Where the filters open: `filterDrawer` (`filter-drawer`, `FilterDrawerPlace`; React's and Vue's prop too).
    - `auto` (the default): `window`, and `table` for a table that is itself in a modal dialog (also a drawer of
      the dialogs): no second layer over the first. The table looks for an open modal `<dialog>` around it,
      through slots and shadow roots, at each render.
    - `window`: the dialogs' drawer (`surface: 'drawer'`) at the window's end edge. `dialog`: a dialog in the
      middle of the window. `table`: the table's own drawer, all of the above.
    - `window` and `dialog` are a form dialog of this package's dialogs (`view/filter-dialog.tsx`,
      `FilterDialog`), in place of the table's own drawer.
    - The table has a dialogs controller of its own, made with its first dialog, mounted in the table's shadow
      root (`.data-table__dialogs`; a modal dialog is in the top layer wherever it is in the tree): the dialog has
      the table's provider, and its content is in the table's shadow tree.
    - The dialog has the title, the close button, Cancel and Apply. Enter in a text input applies (the dialog's
      default button). Closing drops the draft at once, also a changed one: no discard question (filters are
      quickly set again).
    - The dialog's icon is the filter button's, in the accent while filters are set.
    - Right after the dialog's title: the number of filters set, as a badge. In its header (its `headerActions`),
      as in the drawer's: Clear (while filters are set), Reset (while the draft differs from the applied filters);
      they keep the dialog open. The dialog gets the actions only while one of them shows.
    - Its content: the filters and the saved filters as in the drawer (`FilterRows`, `SavedFiltersFooter`), one
      column. In the dialogs' drawer the saved filters are at the bottom, above the buttons; in the centered
      dialog right below the filters. The table renders it, the title, the icon and the header's actions, each
      into an element with the table's stylesheet in a shadow root of its own; the draft is the drawer's state.
      The dialog's first focus is the clicked filter, else the first one.
    - An app's own filter control keeps its place of the table (its slot's name), built with the table's view
      (`FilterDialog.prepare()`), and the content passes that slot on (a `<slot>` of the table's tree among the
      content's children). So it shows in the dialog whoever renders it: the app's node in the table's carrier,
      React, Vue.
    - It goes with its table. The table's own keys and "press outside" are not used there.
    - Tested in the browser (`filter-drawer.browser.test.ts`, React's control in `react/data-table.browser.test.tsx`);
      the jsdom tests name `table` (jsdom has no modal dialogs). The demo's "Filters" has all three.
- The pager: one row of circles, small and close together: previous, the page numbers (seven slots, with gaps),
  next; the current page filled in the accent. Every slot is as wide as the largest page number needs (set inline),
  so the pager keeps its width while paging. In a footer narrower than 28em "18 of 27" in place of the numbers.
  - It shows the rows shown, and marks what loads: a thin ring turns around the clicked page (with the loading bar,
    after its delay), and in the chevron's place of the page size (at once). The rings stand still with reduced motion.
  - The page size in the footer: a subtle select field of the sizes ("25 per page"), always with a value (no clear
    button). In the toolbar's pager (`pager-position="toolbar"`) a menu button: its label is the item range, which
    is no option.
- The actions by what they act on (`generalAction()`, `singleRowAction()`, `multiRowAction()`, `groupAction()`, menus
  as plain objects); the selection mode follows from them (a multi-row action: several rows; a single-row action in
  the toolbar: one; else none). Another page, sort, search or filter clears the selection.
- Editing: one form at a time below its row (`editRow`), or above the rows (`addRow`); an unchanged row closes without
  `saveRow`; a failed save keeps the form with the error's message. The table is inert around it.
  - The select editor always has one of its options: no clear button (its field is `required`, the mark hidden). A
    column that may be empty names that as an option: `{ value: '', label: 'None' }`.
- Rows are moved by their handle (pointer) or Alt+ArrowUp/ArrowDown (`reorder`), also into another group; no sorting
  then.
- Groups (`groupBy`) are runs of the page's rows, as the source gives them: the source sorts by the group first, then
  by the query's sort (only it can keep a group together across pages). Rows of a group that are not together show
  the group again; the table warns. `localPage()` and `localSource()` do it with their own `groupBy`
  (the table's): the group first, in the order of `groupOrder`, then of the groups' first rows; and they give the
  groups' totals, so a header counts its rows over all pages ("10 of 15") and a group of `groupOrder` without rows is
  shown empty (a row can be moved there).
- Rendering: `shared/vdom/` (no dependency), written as JSX with three pragmas per file
  (`/** @jsxRuntime classic */`, `/** @jsx h */`, `/** @jsxFrag Fragment */`), so a copy compiles the same in any
  project, whatever its JSX setting. Every `.tsx` file outside `react/` has them (the React wrappers use React's
  JSX); a test checks it.
  - Components are plain functions, called at once: no state in the view. A component's `key` is its element's, so
    a row keeps its elements when it moves (its focus, its fields). All state is in the model's classes; a
    change asks the element to render (one render per microtask).
  - A prop is set as a property where the element has one, else as an attribute; handlers are `on…` props in lower
    case (`onclick`). A function is only an `on…` prop or a property (a field's `load`). The props a development JSX
    transform adds (`__source`, `__self`) are dropped.
- Layout of `src/main/components/data-table/`:
  - `data-table-element.tsx` (the element: its settings, the model's life, the delegated listeners, the render),
    `controller.ts`, `filters.ts`, `editors.ts`, `actions.ts` (the public builders), `controls.ts`, `icons.ts` (the
    icons as CSS masks), `stylesheet.ts`, `index.ts` (what the main entry exports).
  - `core/`: logic without DOM and without state (the layout of the columns, the grid's tracks, the headers, the
    pager, the grouping, the actions' places, the filters' summaries, `localPage()` and `localSource()`).
  - `state/`: the state, a class per concern: `TableModel` (the query, the loads, the view's snapshot `view()`), with
    `RowSelection`, `RowEditState`, `RowMoves`, `ColumnState`, `FilterDrawerState`.
  - `view/`: the JSX, a file per part (`toolbar`, `table-header`, `table-lines`, `table-cards`, `edit-form`,
    `filter-drawer`, `filter-fields`, `footer`), all with one `ViewContext` (the snapshot, the model, the places);
    `parts.tsx` (what several parts use: `Tag`, `Icon`, `IconButton`, `ActionList`, `Content`); the pointer work as
    plain modules (`row-drag.ts`, `column-resize.ts`, `row-events.ts`, `tooltip.ts`, `event-path.ts`).
  - `styles/`: `base.ts`, `grid.ts`, `panels.ts`.
  - The API types: `src/main/api/data-table/`, a file per topic.
- The table as a CSS grid (`role="table"`): the rows are subgrids, the header and the meta columns (handle, selection,
  details) sticky, the action column sticky at the end; the widths of resized columns inline.
- The header has no band: the plain surface (`backgroundColor`, opaque for the scrolled rows), a line below it.
- Demo: the page "Data table" (`src/demo/data-table/data-table.md`, see "Pages written in Markdown"): a view per
  topic. Its `data.ts`: the rows, and the made-up server's functions (`localPage()` over them, with a delay).
- Tests: `src/test/components/data-table/` (`fixture.ts`: a table in the document with a made-up source, its helpers
  search the shadow root, `placed()` the app's content of a place; a file per topic; `core/` for the logic;
  `slots.browser.test.ts`: the cost of slots; `slot-channel.test.ts`: the slots of a host's own content). The React
  component's: `src/test/react/data-table.test.tsx`, `data-table.browser.test.tsx` (the cost of React content).
- React (`picoui/react`): `useDataTableController(options)` and `DataTable`.
  ```tsx
  const controller = useDataTableController<User>({ source, columns, filters, actions });

  return <DataTable controller={controller} searchable striped pageSize={50} />;
  ```
  - The hook takes the controller's options on every render and returns the controller, the same object for the
    component's life (`reload()`, `editRow()`, the selected rows; no `update()`: the options are the hook's). An
    option that is another value than on the render before goes to the element's controller (`update()`): parts made
    on every render are fine, parts kept (`useMemo`) save the table's work. `rowKey`, `defaultSort` and
    `defaultFilters` count only at the start; an option left out later stays as it was.
  - `DataTable`: the element's settings as props (`density`, `layout`, …, `pageSize`, `pageSizeOptions`,
    `savedFilters`), set as properties only when the prop changed (what the user chose meanwhile, the page size,
    stays); `controller`, set while mounted and freed after; `ref` the element. On the server nothing.
  - The app's content is anything React renders (`ReactNode`: a column's `render`, `renderDetail`, `renderGroup`, an
    own filter or editor, `title`, `subtitle`, `empty`). A text or a number is the table's own text (no slot, no
    React element); anything else is rendered by React itself as a child of the element in a slot (a
    `<span slot>` per content, no portal): the app's context reaches it, and it keeps its state from render to
    render.
  - The slots' names are the React keys: a cell's (`cell-<column>-<row key>`), a row's details and a group's header
    keep theirs; an own filter's control and an editor get a new one per call of the app's function (the table
    calls again for a control that starts anew).
  - How the two work together (`components/data-table/slot-channel.ts`, internal, no entry exports it): the hook
    gives the element, in place of a node, a slotted content (the slot's name and the React node); the element
    renders that slot, and tells which slots it has (`[slotsOf]()`, `[watchSlots]()`: only a change), with the
    label of a filter's or an editor's place, which the component renders beside the content, hidden. The component
    reads them with `useSyncExternalStore`: its render follows at once, before the browser paints, and needs no
    `react-dom`.
  - A render in which slots of the host go has two steps: the element tells the slots that stay, the host removes
    the rest (React, in the next microtask), then the element changes its tree and tells the new slots. While the
    old content is still among the element's children, each slot that goes or comes makes the browser assign all of
    them again: with 500 rows of 20 rendered columns the tree's change took 1.3 s, 25 ms without them. A render
    that waits gives way to a later one.
  - Measured (500 rows a page, `data-table.browser.test.tsx`): 3 rendered columns about 80 ms (texts: 55 ms), 20
    about 490 ms (texts: 245 ms): React's own work for the cells. The element with nodes of the app pages as fast
    as with texts (20 columns: 310 ms, `slots.browser.test.ts`).
  - Its types: the React entry's own where the content differs (`TableContent`, `TextContent`, `TableColumn`,
    `ColumnGroup`, `TableColumns`, `TableFilter`, `LabeledFilter`, `TableFilters`, `ColumnEditor`, `EditField`,
    `TableControllerOptions`, `TableController`; `DataTableProps`), the main entry's for the rest. The entry exports
    the builders too (the actions, the filters, the editors, `localPage()`, `localSource()`, …): one import for a
    React app.

## Later

- The tree view, what it does not have yet:
  - Type-ahead (a typed letter moves to the next node that starts with it), `*` (expands the siblings).
  - The children of a node loaded when it is expanded first (a large tree), with its loading and error state.
  - A node's menu (a ⋯ button, the right click), like the nav tree's items.
  - A badge or a count at the end of a node's row.
  - Several selected nodes (with checkboxes); moving nodes by drag and drop.
  - Right to left: the arrows left and right swapped.
  - A render that keeps the nodes' elements (now the list is built anew: fine for some hundred nodes).
- The ARIA of a menu item with an item menu: nothing tells assistive tech that → opens a menu (not
  `aria-haspopup`: the item's own action is not to open it). To be decided with the data table.
- The option element: content of the app's in an option (icons, markup; the list is in the field's shadow root).
- The dialogs and the toasts in React: props for the toasts' config; `DialogForm`'s `valid` (a Confirm that looks disabled while the form is invalid); flows (a form
  dialog then a toast, a confirmation that runs a change then a toast).
- The toasts behind an open dialog: the stack lies behind a modal dialog's backdrop and is inert there (an "Undo"
  cannot be clicked). Possible: the stack as a popover in the top layer; to be checked in the browser.
- The status view, the login, the nav tree, the top bar and the cockpit: their React components (the app frame has
  one); the data table's
  empty and failed states on the status view.
- The cockpit: menus of the start page's cards (an item's `menu`); the sidebar collapsed to a rail.
- The cockpit's taskbar: reordering the tasks by dragging; the open items marked in the top bar's menus; the bar in the narrow layout.
- The top bar: a phone layout.
- The page header: a subtitle that is more than a text (the board manager's meeting page has a link in it, shown as
  a line of its own below the header).
- The app frame: the modules as a tree beside the content, collapsible to a rail (`nav="tree"`). Open: the tree as
  this package's nav tree (it shows the items without a folder before the folders, another order than the tabs') or
  a list of the frame's own.
- The nav tree: inline actions of a row (a menu's entries as icon buttons before the ⋯), when an app needs them.
- The data table: a hook for the selected rows as state
  (today: `controller.onSelectionChange()` in an effect).
- The data table: selecting text inside one cell only; browser tests (the sticky columns, dragging rows, resizing
  columns, the tooltip); TSDoc for all of its API types.
