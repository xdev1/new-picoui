# picoui

`picoui`: UI elements for any stack, one provider (`<ui-app-root>`: the theme, the
texts) for all of them: form-associated custom elements (the text, textarea, email, password and number fields, the button, the menu button, the select, combo and autocomplete fields,
the date field, the checkbox, the switch, the checkbox and radio groups), the tabs, the context menu, the tooltip, the popover, the dialog, the link, the breadcrumb, the card, the card button, the description list, the meter, the sparkline, the timeline, the pagination, the avatar, the alert, the heading and the text, the layout elements (stack, cluster, flank, grid, columns, center), the split panel, the form layout, the form section, the form actions, the status view, the login, the nav tree, the top bar, the cockpit, the app frame, the page header, the tree view, the list with its detail, the quick search and the event calendar, in the design language's look, and their React wrappers (`/react`) and Vue wrappers (`/vue`, see "Vue"), and an entry for Lit apps (`/lit`, see "Lit");
the data table, built from these elements (see "The data table"); the dialogs and the toasts, with these elements as their buttons
(see "The dialogs", "The toasts");
the file upload (see "The file upload"); the file picker (see "The file picker"); and the date picker (`<ui-date-picker>`), on the date picker core, an
internal folder of its own (see "The date picker").

## Conventions

How code, styles, texts and docs are written: `CONVENTIONS.md`, beside this file. Read it before changing anything here.

On top of it:

- Names: `picoui` is only the name of the project and the package; no type, function, tag or i18n namespace has it.
  The tags' prefix is `ui-` (`<ui-text-field>`), the provider of the theme and the texts is the app root
  (`AppRootElement`, `<ui-app-root>`; React's `AppRoot`), the theme `Theme` (`createTheme()`), the i18n namespace
  `'ui'`.
- For any stack: no UI library, no i18n library (an `I18nAdapter`). The choice fields are built on the combo (`src/main/components/shared/combo/`, internal), the menu button and the context menu on the menu (`src/main/components/shared/menu/`), the date field and the date picker on the date picker core
  (`src/main/components/shared/date-picker/`, see "The date picker").
- Its default look is the design language's: the exception to the CSS rules below.
- Pinned test tools (`package.json`):
  - `jsdom` `30.1.0`: a later one does not focus an element with a `popover` attribute (it has no Popover API to
    show it), so the menus' tests fail.
  - `typescript` `7.1.1-rc`: the first version with the compiler's API (`typescript/sync`), which the elements'
    reference reads the props' types with; the release candidate until 7.1 is released.
    - `@custom-elements-manifest/analyzer` (not pinned) has a TypeScript of its own, only to parse the elements'
      declarations; the project's code is never compiled with it.
  - `playwright` `1.63.0`: the version whose Chromium is installed; a newer one needs `npx playwright install`.

## The components' decisions

- What was decided for a component is beside its API, in its element's folder:
  `src/main/api/elements/<element>/about.md`, its title the component's (a reference like see "The menu" names that
  title); the dialogs' and the toasts' in `src/main/api/dialogs/` and `src/main/api/toasts/`. This file has what spans
  them.
- `about.md`, not `AGENTS.md`: for people and agents alike, and the first file of its folder.
- Decisions about several components are in the folder of the first one (a family's in its owner's: `tabs/`,
  `columns/`'s in `stack/`):
  - `checkbox/`: the checkbox and the groups.
  - `heading/`: the heading and the text.
  - `select-field/`: the choice fields.
  - `stack/`: the layout elements.
  - `textarea-field/`: the textarea, the email and the password field.
- The internal parts have no API folder: theirs are in `src/main/components/shared/combo/` (the combo), `shared/menu/`
  (the menu), `shared/date-picker/` (the date picker core), each in an `about.md` too.
- `CLAUDE.md`, beside this file, lists this file and each of them (`@<path>`): Claude Code reads what is named there.
  A new one is added to the list (`src/test/instruction-files.test.ts` checks it).

## Exceptions to the conventions, and the package itself

- The default theme's values read the design language's `--ui-*` tokens, each with its value of `design-language.css`
  as the fallback (`borderColor: 'var(--ui-color-border, light-dark(#b2b8be, #696a6c))'`): one page-wide look where
  the page has the design language, the same look without it. The themes for Fluent UI and Mantine read those
  libraries' properties the same way (see "Theme"). Only in `themes/`; the stylesheets read the theme. The package defines no
  custom property.
- What npm ships (`files` in `package.json`): `dist/` and `locales/`, not the source, the explorer or the tests.
  - `THIRD-PARTY-NOTICES.md` too: the licenses of the icon sets whose icons are copied into the library (Tabler
    Icons, Bootstrap Icons). An icon copied from another source gets its entry there in the same step,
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
  - Each entry in `exports` has three targets, in this order: `source` (this repository's explorer, or an app that sets the
    condition), `types`, `default`. A test checks them.
  - `.npmrc` has `ignore-scripts`, so packing builds nothing: `npm run build` first.

## The internal entries

- `picoui/internal`, `picoui/react/internal`, `picoui/vue/internal`: what a package beside this one needs to build an element
  like picoui's own (the component library, a field's parts and rules, the themed stylesheets, the texts, the registry;
  `useUiElement` and `createField`; `createComponent` and `createField`). `pico-tiptap` and
  `pico-upload-manager` are built on them.
  - `useInFormDialog()` of `/react/internal`: whether a component is in the content of `dialogs.form()`, for a form that
    is itself on a page and the `DialogForm` in a dialog.
  - `useI18n()` of `/react/internal`: the adapter of the `AppRoot`s around a component, for a package whose React components
    have texts of their own (`app-kit`). A provider element outside React's tree is not asked.
- Not for apps, and no public API: they may change with every version. So such a package needs exactly the version of
  picoui it was released with.
- Only exports of what is there (`src/main/internal/index.ts`, `react/internal.ts`, `vue/internal.ts`): code that only an add-on
  needs is the add-on's.
- An add-on's texts: its own i18n namespace and English master, by `localizerOf(namespace, english, i18n)`; the adapter is
  the provider's.

## The elements' declarations

- An element's API is written before its implementation, without any: a file per element built on the component
  library, `src/main/api/elements/<name>/<name>-element.ts` (a folder per element, also for one of a family:
  `tab/`, `tab-panel/`), with a `declare class <Name>Element` and its TSDoc.
  ```ts
  /**
   * A short text in a pill, e.g. a status, in the color of its tone.
   *
   * @tagname ui-badge
   * @slot - The badge's content: a short text, icons.
   * @csspart base - The pill.
   */
  declare class BadgeElement extends HTMLElement {
    /**
     * What the color says.
     *
     * @default 'neutral'
     * @attr tone
     * @reflect
     */
    tone: BadgeTone;
  }
  ```
  - The class: what the element is (one paragraph), `@tagname` (the tag `picoui/all` registers it under), a `@slot`
    per slot (the default one: `@slot - …`), a `@csspart` per part, a `@fires {Type} name - …` per event it fires
    itself.
  - A property: a field with its description, `@default` (its default as source text: `''`, `[]`, `Infinity`; none
    for a property the class works out), `@attr <name>` (its attribute) and `@reflect` (written back to it). One
    that is only read is `readonly`.
  - A method: its signature and its description.
  - A form-associated element extends `FormAssociatedElement` (`api/common/form-associated-element.ts`: the members of the
    browser's form controls, `form`, `validity`, `checkValidity()`, …), any other `HTMLElement`.
  - The tags are those of the Custom Elements Manifest analyzer (`@custom-elements-manifest/analyzer`, a dev
    dependency), which reads the declarations for the reference (`npm run elements`, see "Stack"). It skips a class
    that its file does not export.
- The class implements its declaration, named through the file's namespace (the two have one name): a member that
  is missing or of another type is a `tsc` error.
  ```ts
  import type * as api from '../../api/elements/badge-element.js';

  class BadgeElement extends component({ … }) implements api.BadgeElement { … }
  ```
- What the compiler cannot check, a test does (`src/test/api/element-declarations.test.ts`), per element: every
  class of the main entry that is built on the component library is declared; its tag is the one `picoui/all`
  registers; whether it is form-associated; each prop's default, attribute and reflection are the class's; the class
  has no public member that is not declared; everything has a description.
- The file also has the element's own types (its props', its events' details), also those other elements use
  (`ButtonVariant`, imported by the menu button's declaration). The entries export these types by name, never the
  declared class: an app's type of an element is its class, which the entries export.
- Not declared: the data table and the provider (`AppRootElement`), which are not built on the component library.

## Registered elements

- `picoui/all`: all of them under the design language's prefix: `<ui-text-field>`, `<ui-textarea-field>`,
  `<ui-email-field>`, `<ui-password-field>`, `<ui-number-field>`,
  `<ui-select-field>`, `<ui-combo-field>`, `<ui-option>`, `<ui-autocomplete-field>`, `<ui-date-field>`, `<ui-date-picker>`, `<ui-checkbox>`, `<ui-switch>`,
  `<ui-checkbox-group>`, `<ui-radio-group>`, `<ui-badge>`, `<ui-avatar>`, `<ui-card-button>`, `<ui-heading>`, `<ui-text>`, `<ui-stack>`, `<ui-cluster>`, `<ui-flank>`, `<ui-grid>`, `<ui-columns>`, `<ui-column>`, `<ui-center>`, `<ui-split-panel>`, `<ui-button>`, `<ui-menu-button>`, `<ui-context-menu>`, `<ui-meter>`, `<ui-sparkline>`, `<ui-timeline>`, `<ui-timeline-item>`, `<ui-pagination>`, `<ui-tooltip>`, `<ui-popover>`, `<ui-dialog>`, `<ui-link>`, `<ui-breadcrumb>`, `<ui-breadcrumb-item>`, `<ui-card>`, `<ui-alert>`, `<ui-description-list>`, `<ui-description-list-item>`, `<ui-form-layout>`, `<ui-form-section>`, `<ui-form-actions>`, `<ui-tabs>`, `<ui-tab>`, `<ui-tab-panel>`,
  `<ui-data-table>`, `<ui-file-upload>`, `<ui-file-picker>`, `<ui-status-view>`, `<ui-login>`, `<ui-nav-tree>`, `<ui-top-bar>`, `<ui-cockpit>`, `<ui-app-frame>`, `<ui-page-header>`, `<ui-tree-view>`, `<ui-list-detail>`, `<ui-quick-search>`, `<ui-event-calendar>`, `<ui-app-root>`.
- `picoui/<element>` (`text-field`, …, `tabs` (the three tab elements), `breadcrumb` (with `<ui-breadcrumb-item>`), `description-list` (with `<ui-description-list-item>`), `timeline` (with `<ui-timeline-item>`), `columns` (with `<ui-column>`), `select-field` and `combo-field` (each with `<ui-option>`), `app-root`, `file-upload`): only that one, and the provider (it configures
  every field); each imports its element's module, not the main entry, so a page loads only what it uses.
- Each registers a subclass (the app may still register the class itself), and skips a tag that is taken (a second
  import, a second bundle, the app's own). `HTMLElementTagNameMap` has each tag's type.
- `sideEffects` in `package.json`: only these files (and CSS), so a bundler keeps their imports and drops the rest.

## Theme

- `darkBackgroundColor`: the ground of the surfaces that are dark in every color scheme (the top bar, the cockpit's
  navigation, their menus and tooltips); what is on them has the theme's colors of a dark scheme (`color-scheme:
  dark`). The design language's `--ui-color-background-dark`; Mantine's `dark-7`, Fluent UI's
  `colorNeutralBackgroundStatic` (dark in both of its themes). No stylesheet has a dark ground of its own.
- `fontFamily`: the font of every element's text, set on each element's host (and on what lies in the top layer
  outside one: a dialog, a toast, the quick search's dialog, a popover's and a tooltip's surface); the date picker's
  theme gets it. The default theme's: the design language's `--ui-font-sans` (`'Inter Variable', Inter, system-ui, sans-serif`:
  Inter where the page has it, else the system's font). The layout
  elements and the link have none: they take the text's around them.
- `Theme` (`api/common/theme.ts`): one theme for every field, CSS values (colors, radii, the popup's shadow, the font, three text
  sizes, `fieldBorderBottomColor`: the bottom line of a field's frame, by default the `borderColor`, also an app's own, `focusRingOffset`: from a control's edge to its focus ring, `-2px`, the ring's width: the whole ring is inside the control, over its border, so no scroll area around a control cuts it (a container needs no room for rings); a ring inside a control has none; a control filled in the ring's color has its ring in `accentTextColor`, `3px` inside its edge, whatever the theme's offset, else the ring would not show: a primary button, also a danger one, a checked box, radio or switch, a chosen segment; only a link's ring is outside, around its text). `createTheme(theme?)` of the entry `picoui/themes`: the default with the given keys on top.
- `createFluentTheme(theme?)` and `createMantineTheme(theme?)` (the same entry): for an app with Fluent UI 9 or Mantine 9, or one
  that likes their look. The values are the other library's custom properties, each with that library's own value as the
  fallback (no dependency on it); the given keys on top.
  - In the style of, not identical to: only what a theme's keys say. Fluent UI's fields show the focus by a `line`.
  - The font: the library's property (`--fontFamilyBase`, `--mantine-font-family`), with its own stack as the fallback.
  - Fluent UI sets its properties on its `FluentProvider`, so `<ui-app-root>` belongs inside it.
  - A neutral color is a `light-dark()`: the property, and on a dark ground a value for dark (Mantine's shade `dark-N`,
    Fluent UI's fixed value, as it has no property for it). The property has only the page's side, and the top bar and the
    cockpit's navigation are dark on a light page too. So an app's own dark neutral colors of Fluent UI are given as keys.
  - Accent, text on it, danger, corners, shadow and font sizes: the property alone.
- The stylesheets' placeholders `var(--ui-…)` are the theme's keys in kebab case (`--ui-border-color`; a digit
  stays with its word: `--ui-heading1-font-size`); an unknown one throws. One stylesheet per source and theme (`components/shared/stylesheet.ts`, `themedStyleSheet`), shared by the
  fields of that theme.
- The popups of the choice fields and of the menus read it themselves (no theme of their own). Only the date
  picker's theme is made from it (`pickerThemeOf`, one per theme): the date picker core has its own, as it imports
  nothing of the package.
- Every size in an element's stylesheet is in `em` (borders, shadows and fine marks in `px`), never `rem`, also the layout of
  the cockpit and the app frame. The base is the host's font size, the theme's `largeFontSize` (`1rem`, so an `em` is 16px),
  whatever the page's. So the theme's sizes scale a whole element, and nothing depends on the page's root (an app with
  `html { font-size: 62.5% }`; Mantine's `--mantine-scale` is in its font sizes, so no scale of our own).
  - The smaller texts have the theme's `fontSize` or `smallFontSize` themselves, on the text, not on the boxes around it, so a
    box keeps the host's `em`. The app's content (the default slot of the cockpit, the app frame, the card, the form layout and section, the
    login and the status view) has the host's size; a slot in a bar (`end`) has the bar's text size.
  - A box that holds its text directly (an input's frame, a button, a tab, a badge, a label) has the text's size, and its
    `em` are that one's; an icon button in it has `largeFontSize` again. The same for a native `<button>` or `<input>` with
    sizes, and a heading: the browser gives them a font size of their own.
  - Not from the host: a subtle select and a link have the text size around them; the button and the badge set theirs on their only box.
  - Only the themes' font sizes are in `rem`, so the whole follows the browser's text size.
  - Tests: no `rem` in the sources (`no-rem.server.test.ts`), and the same sizes with another root (`em-sizes.browser.test.ts`).
- A touch screen (`@media (pointer: coarse)`: the main pointer is a finger), in the elements' stylesheets, by
  themselves: no property, no theme key, nothing for the app to do. What a finger hits is 44px
  (`2.75 × largeFontSize`).
  - A field with a frame is that high, and its text has `largeFontSize` (16px): a phone's browser zooms into a
    field of smaller text. The last rules of each field's stylesheet (`touchFieldCss` of `shared/field-parts.ts`).
    Not a subtle select; a textarea of one line is as high, by its padding.
  - A button with a text is that high, and at least as wide. A small one, a link and one with only an icon keep
    their look, so a row of them keeps its layout; only their area to tap grows, around their middle (see "The
    button").
  - A checkbox's, a switch's and a radio's row, a segment, a tab and a data table's row are that high.
  - The nav tree's rows and the menus' sheets have their own rules of the same size.
- The height of a field with a frame, and of a segmented radio group: 32px at a text of 14px, from a line height of `1.4`,
  `0.375em` of padding and the border, no fixed height and no `rem`: it grows with its text.
  Its text has the theme's `fontSize`, like the labels and the buttons, whatever the page's (the `font-family` is the theme's);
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
  - Its rules are a block `@supports (--ui-error-placement: overlay) { … }` in the stylesheet source: valid CSS
    for the tooling, decided by `themedStyleSheet` before the browser sees it (`@media all` or `@media not all`); no
    custom property, no `if()` or style query at run time.
- The theme of a field is its provider's (see "The provider"), the default without one.
- For what cannot read CSS (a canvas, another library), the entry `picoui/themes` has (`themes/observe-theme.ts`):
  - `observeTheme(element, listener)`: the theme at an element with real values (`rgb(…)`, `px`), at once and after
    each change (the provider's theme, the color scheme, an attribute of an element around it). Returns the function
    that ends it. An element not shown yet: as soon as it is.
  - `resolveColor(element, color)`: one CSS color as `rgb(…)`.
  - Used by `pico-chartjs`, a package of its own.
- A switch of the look at run time also works by CSS alone: a theme's values may follow the page (`light-dark()`, the
  page's tokens), with no new theme.

## Names

- `<Field>Element` for the element's class (`TextFieldElement`, `TextareaFieldElement`, `EmailFieldElement`, `PasswordFieldElement`,
  `NumberFieldElement`, `ButtonElement`, `MenuButtonElement`,
  `SelectFieldElement`, `ComboFieldElement`, `FieldOptionElement`, `AutocompleteFieldElement`, `DateFieldElement`, `DatePickerElement`, `CheckboxElement`,
  `SwitchElement`, `CheckboxGroupElement`, `RadioGroupElement`, `AvatarElement`, `CardButtonElement`, `HeadingElement`, `TextElement`, `StackElement`, `ClusterElement`, `FlankElement`, `GridElement`, `ColumnsElement`, `ColumnElement`, `CenterElement`, `SplitPanelElement`, `ContextMenuElement`, `TooltipElement`, `PopoverElement`, `DialogElement`, `LinkElement`, `BreadcrumbElement`, `BreadcrumbItemElement`, `CardElement`, `MeterElement`, `SparklineElement`, `TimelineElement`, `TimelineItemElement`, `PaginationElement`, `AlertElement`, `DescriptionListElement`, `DescriptionListItemElement`, `FormLayoutElement`, `FormSectionElement`, `FormActionsElement`, `TabsElement`, `TabElement`, `TabPanelElement`, `ListDetailElement`, `QuickSearchElement`, `EventCalendarElement`, `FilePickerElement`): a plain class, no constructor arguments, no factory. The app registers
  it under a tag of its choice: `customElements.define('app-text-field', TextFieldElement)`; a second tag needs a
  subclass (`class extends TextFieldElement {}`: the browser registers a class once), as the React wrappers do.
- The i18n namespace `'ui'`; the validity's keys after the `ValidityState` flag they explain (`valueMissing`,
  `tooShort`, `tooLong`, `badInput`, `rangeUnderflow`, `rangeOverflow`, `typeMismatchEmail`; `valueMissingCheckbox`, `valueMissingSwitch` and `valueMissingOption` for the checkbox, the switch and the groups), the buttons' labels by their part (`clearValue`, `chipRemove`, `chipsMore`, `stepDown`, `stepUp`, `showPassword`).
- `AppRootElement`: the provider element (its suggested tag `<ui-app-root>`).
- The React components `<Field>` (`TextField`, `Button`, …), their props `<Field>Props`; `AppRoot`, its props
  `AppRootProps`.

## Layout

- `src/main/components/`: one folder per element, named like its folder in `src/main/api/elements/` (the tag without
  `ui-`), with the element in `<element>-element.ts`; what a family shares in its owner's folder; its tests in the same folder under `src/test/components/` (a test of several
  components in `src/test/components/` itself: `check-fields.test.ts`, `choice-fields.test.ts`, `text-kinds.browser.test.ts`).
  - `text-field/`, `textarea-field/`, `email-field/`, `password-field/`, `select-field/`, `combo-field/`,
    `autocomplete-field/`, `checkbox/`, `switch/`, `checkbox-group/`, `radio-group/`, `badge/`, `avatar/`, `card-button/`, `meter/`, `button/`, `menu-button/`,
    `context-menu/`, `tooltip/`, `popover/`, `link/`, `card/`, `alert/`, `description-list/`, `description-list-item/`, `form-layout/`, `form-section/`, `form-actions/`, `heading/`, `text/`, `stack/`, `cluster/`, `flank/`, `grid/`, `center/`, `app-root/`: only the element.
  - `split-panel/`: `split-panel-element.tsx`, `styles.ts` (see "The split panel").
  - `sparkline/`: `sparkline-element.tsx`, `path.ts` (`linePathOf`, `numbersOf`: the line's path, no DOM; see "The
    sparkline").
  - `pagination/`: `pagination-element.tsx`, `slots.ts` (`pagerSlots`: the page numbers and their gaps, no DOM),
    `styles.ts` (see "The pagination").
  - `timeline/`: `timeline-element.tsx`, `item-channel.ts` (what the two say to each other; see "The timeline");
    `timeline-item/`: only the element.
  - `columns/`: `columns-element.ts`, `column-channel.ts` (the count the columns tell their columns; see "The layout
    elements"); `column/`: only the element.
  - `breadcrumb/`: `breadcrumb-element.tsx`, `item-channel.ts` (what the two say to each other; see "The
    breadcrumb"); `breadcrumb-item/`: only the element.
  - `field-option/`: only the element (the select and the combo field's option as markup, see "The choice fields").
  - `number-field/`: also `styles.ts` (the text field's CSS and the step buttons), `locale-number.ts` (`parseNumber`,
    `formatNumber`, `isNumberDraft`: a number in the locale).
  - `date-field/`: also `format-date-value.ts` (the value in the locale), `styles.ts` (the field, the popover).
  - `date-picker/`: only the element (see "The date picker").
  - `tabs/`: `tabs-element.ts`, `tab-channel.ts` (`syncTabs`, the owner's internal method a tab or panel calls on a
    change), `styles.ts` (the tablist, and the tabs and panels through `::slotted`); `tab/`, `tab-panel/`: only the
    element.
  - `file-upload/`: the file upload (see "The file upload").
  - `file-picker/`: `file-picker-element.tsx`, `entries.ts` (the columns, the order, the type filter; no DOM),
    `styles.ts`, `icons.ts` (see "The file picker").
  - `data-table/`: the data table (see "The data table", its folders there).
  - `dialog/`: `dialog-element.ts`, `dialog-channel.ts` (what the controller's element and its shell say to each
    other, internal symbols), `styles.ts`, `icons.ts` (the header's buttons), `scroll-lock.ts` (see "The dialog").
  - `dialogs/`: the dialogs (see "The dialogs", its folders there).
  - `toasts/`: the toasts (see "The toasts", its files there).
  - `status-view/`: only the element (see "The status view").
  - `login/`: only the element (see "The login").
  - `nav-tree/`: `nav-tree-element.tsx`, `groups.ts` (`groupsOf`, `foldersOf`: the grouping, no DOM), `parts.tsx`
    (`iconOf`, `badgeOf`: shared with the top bar), `styles.ts` (with `navTreeBadgeCss`; see "The nav tree").
  - `top-bar/`: `top-bar-element.tsx`, `user.tsx` (`avatarOf`, `userMenuOf`: shared with the cockpit), `styles.ts`
    (see "The top bar").
  - `cockpit/`: `cockpit-element.tsx`, `task-menu.ts` (`taskMenuOf`: a task's context menu), `styles.ts` (see
    "The cockpit").
  - `app-frame/`: `app-frame-element.tsx`, `styles.ts` (see "The app frame").
  - `page-header/`: only the element (`page-header-element.tsx`; see "The page header").
  - `tree-view/`: only the element (see "The tree view").
  - `list-detail/`: `list-detail-element.tsx`, `styles.ts` (see "The list with its detail").
  - `quick-search/`: `quick-search-element.tsx`, `shortcut.ts` (a shortcut's text: `parseShortcut`,
    `matchesShortcut`, `shortcutLabelOf`; no DOM), `styles.ts` (see "The quick search").
  - `event-calendar/`: `event-calendar-element.tsx`, its views, its dates and its layout without DOM (see "The event
    calendar", its files there).
  - `shared/`: the code of several components, never of one, and it never imports a component's folder; public or
    internal is decided by the entries' exports (`createMenu()` of `menu/` is public), not by the folder:
    - `utils.ts` (`constant`, for fixed data that reaches the app; `react/` uses it too).
    - `initials.ts` (`initialsOf`, internal: the initials of a label, of its first two words; the top bar's, the cockpit's
      and the app frame's).
    - `badge-styles.ts` (`badgeCss`, internal: a badge's pill and the colors of its tones, the meter's too; the badge's, the nav tree's
      and the top bar's).
    - `registry.ts` (`createRegistry`: this package's elements under internal tags, `internal-<name>-<n>`; the React
      components' and the data table's).
    - `app-content.ts` (`Icon`, `ItemContentPlace`, `iconElementOf`, `contentElementOf`, `addContentRenderer`, `mountContent`: the app's icons and content; see "Icons and content").
    - `vdom/`: a virtual DOM, internal (`h`, `render` with keyed children, `Fragment`, `renderToString`, `hydrate`; see "The data
      table", "Rendering"); its tests in `src/test/components/shared/vdom/`.
    - `screen-styles.ts` (`screenCss`, internal: a screen with a card, the brand, the footer and the hint; the status
      view's `screen` layout and the login).
    - `search.ts` (`searchWords`, `matchesWords`, `rankOf`, `markedRanges`, internal: searching a list by a typed
      text, no DOM; the quick search's and the cockpit's start page's).
    - `tooltip.ts` (`withTooltip`, internal: an element of a render with a component's tooltip element around it;
      the top bar's, the cockpit's, the nav tree's and the app frame's).
    - `reveal.ts` (`focusRevealed`, `REVEAL_REQUEST`, internal: the focus on an element that may be in a part
      not shown, which the containers around it show first; the fields', the form validation's and the dialogs'
      for a form's first invalid field, answered by the tabs).
    - `open-popovers.ts` (`noteOpenPopover`, `closePopoverIn`, internal: the open `popover="auto"`s of the elements,
      which the dialog closes before itself on Escape; an element that opens one notes it).
    - `home-icon.ts` (`homeIcon`, internal: Tabler's `home` as a CSS image; the cockpit's "Home" and the app
      frame's first crumb).
    - `logo.ts` (`defaultLogoCss`, internal: the default logo, four squares, two of them lighter, as a mask in
      the accent; `<span class="default-logo">` is the fallback of the slot `logo` in the top bar, the cockpit, the
      login and the status view; the cockpit gives it to the slot it passes on to its top bar, whose own fallback
      does not show behind an assigned slot).
    - `elements.ts` (`elementOf()`, `slotOf()`, `isFilled()`: building a static shadow DOM by hand).
    - `element-base.ts` (`ElementBase`: the class every element extends, see "Server rendering").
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
          over; so is one of an accessor of the class's own (a choice field's `value`, `options`), once the element is
          connected.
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
      - The config has only what runs (`type`, `default`, `attr`, `check`, `normalize`, `styles`, the events'
        classes). What an element is for its users (its description, each prop's, its slots, parts and events) is
        its declaration in `src/main/api/elements/`, which its class implements: see "The elements' declarations".
        A new prop, slot, part or event is declared there first.
      - The React props: a prop that sets the element's property of the same name has no TSDoc of its own (the API
        reference takes the element's description); only a React-only prop has one (`onChange`, `bind`, `children`).
        An element moved onto the component library gets its declaration, and its React component's React-only
        props their TSDoc, in the same step.
      - The events table (`events`): per event the element fires itself a plain object, like a prop's on several
        lines: its `type`, the event's class with a detail's type as its type argument (`Event`,
        `CustomEvent<PanelToggleDetail>`: a value, no cast).
        ```ts
        events: {
          toggle: {
            type: CustomEvent<PanelToggleDetail>,
          },
        },
        ```
        - The element's `addEventListener` and `removeEventListener` are typed by it (`EventListeners`): a listener
          of `toggle` gets the `CustomEvent<PanelToggleDetail>`. A declared event of a name the DOM has too
          (`toggle`, `change`) has the declared type.
        - The element still dispatches its events itself; the table does not fire them.
      - `declarationOf(Class)`: the props of a class as one object (`ComponentDeclaration`: each with the word of
        its type, its default and its attribute; whether the class is form-associated), also for a subclass (the
        class registered under a tag); `undefined` for a class that is no component. The React and the Vue
        components are made from it.
      - `observedAttributes` of the config: attributes of the host that are no props, whose change renders (the
        ARIA attributes the button hands on to its inner button, read in its render; the choice fields' and the
        tabs' `value`, the start value of an accessor).
      - A getter (and setter) of a class's own that cannot be a prop (TypeScript forbids an accessor over a prop: a
        value derived from the props, like the choice fields' `value` over `values`, `selectedOptions`, a tab's
        `selected`; or one that reads its children, an option's `label`) is no part of the config: its declaration
        has it, as a field without a `@default`.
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
      its option elements say to each other), `choice-field-styles.ts` (the frame, the chips).
    - `checkbox-controller.ts` (the checkbox's and the switch's props, parts, events and `CheckboxController`, by its
      kind), `option-group-controller.ts` (the two groups' and `OptionGroupController`),
      `check-field-styles.ts` (the design language's `.ui-checkbox` and `.ui-radio`, the switch, the options).
    - `button-styles.ts` (the button: `buttonStyles`, a `css` source; and the menu button's chevron), `attributes.ts` (enum attributes),
      `implicit-submit.ts` (`submitImplicitly`: Enter in a field clicks the form's default button; `isSubmitButton`,
      the button's internal key),
      `form-layout-channel.ts` (the form layout's placement of the labels, which its fields show as custom states).
    - `date-picker/`: the date picker core, internal (see "The date picker"); `date-picker-props.ts`,
      `picker-theme.ts`: what the date field and the date picker element share.
    - `layout.ts` (the layout elements' `gapProp`, `alignProp`, their CSS, `cssLength`, `LengthStyle`).
    - `combo/`: the combo, internal (no entry exports it; its tests in `src/test/components/shared/combo/`): `create-combo.ts`
      (`createCombo`: the state, the keys, loading, picking, the popup), `combo-popup.ts` (`comboPopup`, the ready popup),
      `options.ts` (the order by group, the highlight's steps, the type-ahead's match; no DOM), `placement.ts` (the popup's
      placement, adopting a stylesheet), `popup-styles.ts`, `types.ts`.
    - `menu/`: the menu: `create-menu.ts` (`createMenu`, public: the state, the trigger, the keys, submenus, the
      point, the popup; its types in `api/common/menu.ts`), `create-popup-menu.ts` (`createPopupMenu`, internal: the menu
      button's popup menu), `items.ts` (the highlight's steps, the type-ahead's match; no DOM), `placement.ts`,
      `popup-styles.ts`, `types.ts` (the popup menu's, internal); its tests in
      `src/test/components/shared/menu/`.
- `src/main/ui/`: `index.ts` (the entry `picoui/all`), one file per element (`text-field.ts`, …: the entry
  `picoui/text-field`, …), `rich-text-editor.ts` (`defineUiElement`).
- `src/main/internal/`: `index.ts` (the entry `picoui/internal`, see "The internal entries").
- `src/main/themes/`: `index.ts` (the entry `picoui/themes`), `default.ts` (`createTheme`, the internal
  `defaultTheme`), `fluent.ts`, `mantine.ts`, `theme-with.ts` (a theme with an app's keys on top), `observe-theme.ts` (`observeTheme`,
  `resolveColor`).
- `src/main/texts/en.ts`: the English texts (the master); the MF2 messages in `locales/en.json` and `de.json`.
- `src/main/api/`: `elements/` (a folder per element: its declaration, see "The elements' declarations", and its
  `about.md`; the declaration also with its element's own types: `button/button-element.ts` has `ButtonType`, `ButtonVariant`, `ButtonSize`, `nav-tree-element.ts` the
  `NavTree…` types; a type of one element that others use too is its owner's: the menu button's `ButtonVariant`, the
  top bar's `NavTreeItem`; `data-table/`: the data table's, which has no declaration), and `common/`, a file per topic
  for the types of no single element: `menu.ts` (`Menu`, `MenuConfig`,
  `MenuSettings`, `MenuState`, `MenuHandle`, `MenuPlacement`, `MenuEntry`, `MenuItem`, `MenuSection`, `SubmenuItem`),
  `field-option.ts` (`FieldOption`, `FieldOptionLoader`: the choice fields', the groups' and the data table's
  filters'), `option-group.ts` (`OptionsOrientation`: the two groups'), `layout.ts` (`LayoutGap`, `LayoutAlign`: the
  layout elements'), `icon.ts`, `content.ts`, `i18n.ts` (`I18nAdapter`, `TextParams`: the master of the copy in the
  date picker), `texts.ts`, `theme.ts` (`Theme`), `form-associated-element.ts` (the declared base of the form-associated
  elements); `dialogs/`, `toasts/` (each with its `about.md`).
- `src/main/react/`: the React add-on, in one piece (removable as a whole): `app-root.tsx` (`AppRoot`),
  `fields.ts` (every field), `option.tsx` (`Option`), `columns.ts`, `create-field.ts` (`createField`: what they share), `button.tsx`, `menu-button.tsx`, `context-menu.tsx`, `tooltip.tsx`, `popover.tsx`, `split-panel.tsx`, `dialog.tsx`, `link.tsx`, `card-button.tsx`, `breadcrumb.tsx`, `card.tsx`, `meter.tsx`, `sparkline.tsx`, `timeline.tsx`, `pagination.tsx`, `alert.tsx`, `description-list.tsx`, `form-layout.tsx`, `form-section.tsx`, `form-actions.tsx`, `tabs.tsx`,
  `app-frame.tsx`, `page-header.tsx`, `tree-view.tsx`, `list-detail.tsx`, `quick-search.tsx`, `event-calendar.tsx`, `status-view.tsx`, `login.tsx`, `nav-tree.tsx`, `top-bar.tsx`,
  `cockpit.tsx`,
  `data-table.tsx` (`DataTable`, `useDataTableController`), `use-form-validation.ts` (`useFormValidation`), `use-file-picker.ts` (`useFilePicker`), `bind.ts` (`withBinding`: a binding's props beneath the given
  ones), `use-ui-element.ts` (`useUiElement`: what every component of an element does), `host-props.ts` (`useHostProps`: the
  props of every HTML element), `assign-ref.ts`, `overlays.ts`
  (`useDialogs`, `useToasts`), `api/` (its API types, a file per topic: `elements.ts`, `data-table.ts`, …).
- `src/main/vue/`: the Vue add-on, in one piece like React's (see "Vue"): `create-component.ts` (`createComponent`,
  `createField`), `fields.ts`, `elements.ts` (the other elements), `data-table.ts`, `overlays.ts` (`useDialogs`,
  `useToasts`, `DialogForm`), `file-picker.ts` (`useFilePicker`), `app-root.ts`, `content.ts` (`RenderContent`: the app's content at a place of an
  element), `plain.ts` (`plain`: a prop's value without Vue's proxies), `api/`.
- `src/main/lit/`: the entry for Lit, in one piece like the two (see "Lit"): `content-renderer.ts` (templates as icons
  and items' content), `overlays.ts` (`DialogsController`, `ToastsController`), `data-table.ts`
  (`createDataTableController`), `form-controller.ts` (`FormController`), `bind.ts` (`bind`), `api/`.
- `src/main/testing/`: `jsdom.ts` (the entry `picoui/testing/jsdom`, see "Testing in an app").
- `src/main/wrappers/`: what the React, the Vue and the Lit add-on share, internal, without any framework in it; `C` is what the
  framework renders:
  - `prop-sync.ts` (`createPropSync`: an element's properties set from a component's props, by what its class declares).
  - `overlays.ts` (`createOverlays`: the dialogs' and toasts' controllers with content `C`, and the link of a
    `DialogForm`), `content-portals.ts` (the content of their places, which the framework renders).
  - `place-portals.ts` (`createPlacePortals`, `createPlaceRenderer`: a framework's icons and content in their places; see "Icons and content").
  - `file-upload.ts` (`resultsOf`: the results of the uploaded files, a binding's value).
  - `file-picker.ts` (`createFilePickerHost`: the file picker of `useFilePicker()`, see "The file picker").
  - `form-validation.ts` (`createFormStore`: a form's state on a schema, see "The form validation").
  - `table-options.ts` (a table's options with content `C` as the element's controller takes them),
    `table-sync.ts` (`syncTableProps`).
  - `api/`: the types with content `C` (`DialogsControllerOf<C>`, `TableColumnOf<C, Row>`, …); each add-on's `api/`
    names them with its own content.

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

## Icons and content

- Every `icon` of an item, an action, a provider (and the nav tree's `headlineIcon`) is an `IconContent` (`api/common/icon.ts`): the
  union of the members of the interface `IconTypes`. Its own is `image`: a CSS image (`url(…)` of an SVG), drawn as a
  mask in the color of its place.
- A menu item's `content` (and an entry's of the list with its detail) is an `ItemContent` (`api/common/content.ts`), the same with the interface `ContentTypes`. Its own is
  `node`: a function that makes a DOM node (not the node: a menu may be shown at two places, e.g. ⋯ and the right click).
- The entries `/react` and `/vue` extend both (`declare module`, in their `place-portals.ts`): `react`, a `ReactElement`; `vue`,
  a `VNode`. Each entry's `index.ts` names that file (`export type {} from './place-portals.js'`), else the built types
  would not have it. In a project with both entries an icon may be either, everywhere. `/lit` likewise, in its
  `content-renderer.ts`: `lit`, a `TemplateResult`, rendered by Lit's `render()` right into the container.
- The mechanism (`components/shared/app-content.ts`), for both:
  - The place (`internal-place-<n>`): `<Icon>` and `<ItemContentPlace>` in the virtual DOM, `iconElementOf()` and `contentElementOf()` where an element builds
    its DOM itself (`previous`: the element of the last render again, so the content stays). The place's CSS gives an icon
    only the size and the `color`, no `mask` and no `background`. A CSS image it draws itself.
  - The container (`internal-content-<n>`): anything else is in one, a child of the element the app made, so in the app's
    own DOM: its CSS reaches it (`<IconUsers className="size-4" />`), as the data table's cells. A slot leads to it, passed on by each
    of this package's elements in between (`passContentOn()`: the shadow roots that do; a menu in the nav tree in the
    cockpit has three).
  - The renderer (`addContentRenderer()`, internal): the first that `matches` renders into the container, and unmounts when the place
    stays out of the document (a move is none). No renderer: a warning.
  - `mountContent()` (in `picoui/internal`): the same renderers in a container a package beside this one gives, for a content
    of its own.
- A framework's is rendered by the component of the element it is in (a portal, a `<Teleport>`): everything around the
  component reaches it. In an element no component made (`<ui-nav-tree>` in JSX) by a root of its own, without contexts. All
  changes of a tick are one.
  - React: the portals are always the element's last child. With a text as its only child React would replace all the
    element's children when the text changes, the containers too.
- Added where the components are made (`use-ui-element.ts`, `create-component.ts`, the data tables), not by an import for
  its effect only, which a bundler drops (`sideEffects`). Lit has no components: `/lit` adds it when it is loaded, and is
  named in `sideEffects`.
- A slot for an icon (the app frame's, the status view's) is content as always, not an `IconContent`.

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
  (`wrappers/api/form-validation.ts`): no dependency; Zod is a dev dependency, for the tests and the explorer. The schema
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
  provider's language (`valueMissing`; the `AppRoot` around the component, else the provider around the `<form>`), a list and a box the schema's.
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

- The components are plain exports (`TextField`, `TextareaField`, `EmailField`, `PasswordField`, `NumberField`, `SelectField`, `ComboField`, `Option`, `AutocompleteField`,
  `DateField`, `DatePicker`, `Checkbox`, `Switch`, `CheckboxGroup`, `RadioGroup`, `Badge`, `Avatar`, `CardButton`, `Meter`, `Sparkline`, `Timeline`, `TimelineItem`, `Pagination`, `Heading`, `Text`, `Stack`, `Cluster`, `Flank`, `Grid`, `Columns`, `Column`, `Center`, `SplitPanel`, `Button`, `MenuButton`, `ContextMenu`, `Tooltip`, `Popover`, `Dialog`, `Link`, `Breadcrumb`, `BreadcrumbItem`, `Card`, `Alert`, `DescriptionList`, `DescriptionListItem`, `FormLayout`, `FormSection`, `FormActions`, `Tabs`, `Tab`, `TabPanel`, `StatusView`, `Login`, `NavTree`, `TopBar`, `Cockpit`, `AppFrame`, `PageHeader`, `TreeView`, `ListDetail`, `QuickSearch`, `EventCalendar`), no
  factories. `<AppRoot i18n theme>`
  renders an internal provider element (`internal-app-root-<n>`) with them as its properties (React sets them
  before the element is connected, so the fields get them at once); a change
  applies in place, nothing remounts. A prop left out is the outer provider's (an `AppRoot`'s, or a provider
  element's around the React root); without any provider, English and the default theme. The theme is kept while its values stay the same. On the server it renders only its children.
- A component's element belongs to the `AppRoot` around the component in React's tree, also in a portal
  (`createPortal` to `body`): React's context has the `AppRoot`'s provider element (`react/ui-config-context.ts`:
  `ProviderContext`, `useProviderAssignment`), which the component's element asks, like every element its provider
  (see "The provider"). The adapter and the theme themselves are not in React's context in the browser. Without an
  `AppRoot` in React's tree, the provider around the element in the document.
- Each component registers one subclass of its element on its first render on the client, under the first free tag
  of `internal-text-field-<n>`. On the server it renders nothing.
- Every component of an element (not `AppRoot`, not `DataTable`) is written on one hook, `useUiElement(tagOf, props,
  options)` (internal), so it shows only what is its own:
  - The hook: the element under its tag, the provider's config, the app's `ref`, the props of every HTML element
    (below), and the server's output (`server`; nothing by default).
  - One render: the element is kept in a ref, not in state, so the hook's first layout effects have it (React gives
    a host element before its parent component's effects run). The app's first effects find its `ref` set and the
    props on the element (`useEffect(() => ref.current.focus(), [])`); `DataTable`'s `ref` likewise.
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
    - It also gives the element the attribute `autofocus`, as markup and Vue have it: the dialog chooses its first
      focus by that attribute a frame after it opened, so a field with `autoFocus` in a `Dialog` keeps the focus.
  - Not the props of a certain HTML element, which would do nothing here: a button's `formAction`, `popoverTarget`.
    The button's `name` and `value` are its element's (see "The button"); `form`: the `id` of a form it is outside
    of (form association has it).
- Every field is made by `createField(name, Class, options)` (internal), on that hook:
  - Its props are those its class declares (`declarationOf`), with the declared defaults for "not set"
    (`createPropSync`): a new prop of an element needs only its type in `react/api/`. So no table of them here.
  - `valueProp` (`value`, `values`, `checked`): set last and only when given (controlled), a list compared by its
    entries; `onChange` gets it on `changeEvent`.
  - A controlled field shows its prop, like React's `<input value>`: after each change by the user the component
    renders again and puts the prop's value back where the app did not take the user's (an `onChange` that
    ignores or filters). With an `onChange` that sets a state it is the app's one render; without a value prop
    there is none. Tested in `src/test/react/controlled-fields.test.tsx`.
  - `bind`, `onChange`, `onBlur`: once, for all of them.
  - The options are what the class does not say: `defaults` (members that are no declared props: `defaultValue`,
    `defaultChecked`, a group's `options`), `onlyGiven` (a choice field's `options`, else its `Option` children count,
    and `selectedOptions`, both before the values; `indeterminate`, no prop of the component: what a script set
    stays), `adapt` (React's names: `autoComplete`; a choice field's `value` as
    `values`), `children` (the slot `start`).
- `SelectField` also `variant`. `SelectField`, `ComboField`, `AutocompleteField`: the common props (`name`, `label`, `description`, `placeholder`,
  `required`, `disabled`, `multiple`, `maxChips`), `values` (or `value`) set when given and different, the kind's own first
  (`options`, or `Option`s as its children; `load`, `minQueryLength`, `selectedOptions`), so the values find their labels; `onChange(values)` on
  `change`, `onBlur()`; `ref`.
- `NumberField`: like the text field's (`defaultValue` before `value`; `value` when given, `number | null`), with
  `min`, `max`, `step`; `onChange(value)` on every `input`.
- `DateField`: `selectionMode`, `minDate`, `maxDate`, `maxSheetCount` and the common props, then `value` (set when
  given and different: read in the mode); `onChange(value)` on `change`, `onBlur()`; `ref`.
- `Checkbox` and `Switch`: `value`, `defaultChecked`, `checked` (when given) and the common props; `onChange(checked)`.
  `CheckboxGroup`: `options`, `orientation`, `values` (when given); `onChange(values)`. `RadioGroup`: `options`,
  `orientation`, `appearance`, `value` (when given); `onChange(value)`. `onBlur()`, `ref`.
- `DataTable` and `useDataTableController()`: see "The data table", "React".
- The dialogs and the toasts: `useDialogs()` and `useToasts()`, the controllers of the nearest `AppRoot`, with its
  theme and texts. No providers of their own, and no controller for the app to make: outside an `AppRoot` the hooks
  throw.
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
  - Each `AppRoot` has a dialogs controller of its own, mounted in its provider
    element; made with the first dialog, its open dialogs aborted when the `AppRoot` goes.
  - The toasts of every `AppRoot` are in one stack, the page's (`createToastStack()`, internal: the toasts
    controller's), made by the outermost `AppRoot` with the first toast and mounted in it, removed with it. Each toast
    names its `AppRoot`'s provider (`toastProvider`, `toasts/spec.ts`): it has that provider's theme and texts (a
    look per provider in the stack, `data-look`; its buttons and content assigned to the provider), and goes when its
    `AppRoot` goes. `configure()` and `dismissAll()` of any `AppRoot` act on the one stack.
  - The same methods, handles and answers as the elements' controllers.
  - Content is anything React renders (`ReactNode`: a dialog's `title`, `subtitle`, `headerActions`, `icon`, `intro`, `content`,
    `outro`, `details`, also in `update()`; a toast's `title`, `icon`, `message` and its actions' `label`s). A text
    (or a number) is the element's own; for anything else the element gets an empty container (`display:
    contents`), which the `AppRoot` renders the content into through a portal (`react-dom`'s `createPortal`): the
    app's context reaches it, it keeps its state while the dialog is open, and a form's content is this package's
    React fields. The same place keeps its container, so an `update()` of another place leaves it alone.
  - The content of a dialog or toast goes once its container left the document (looked at twice a second, only
    while there is content): a dialog that closes still shows it.
  - Its types: the React entry's own where the content differs (`DialogContent`, `DialogViewConfig`, `DialogConfig`,
    `ConfirmDialogConfig`, `DecideDialogConfig`, `PromptDialogConfig`, `PromptProcessConfig`, `FormDialogConfig`,
    `FormProcessConfig`, `FormAttemptsConfig`,
    `ProgressDialogConfig`, `ProgressDialogViewConfig`, `DialogHandle`, `FormAttemptsHandle`, `ProgressDialogHandle`,
    `DialogsController`,
    `DialogScope`; `ToastContent`, `ToastAction`, `ToastOptions`, `ToastSpec`, `ToastHandle`, `ToastsController`,
    without `destroy()`; `DialogFormProps`, `DialogFormConfirm`, `DialogFormResult`), the main entry's for the rest
    (the answers, the buttons, `FormDialogData`).
  - `DialogForm` (`confirm`, `dirty`, `children`; `dialog-form.ts`): in the content of a form dialog
    (`dialogs.form()`), for a form that confirms its dialog itself: its state is in the content (a form engine's
    hook), not with the dialog's caller. It renders only its children (the dialog has the `<form>`). It throws
    outside a form dialog's content, and in a dialog with `process`: one of the two does the work.
    ```tsx
    <DialogForm confirm={form.requestSubmit} dirty={form.isDirty}>
      <TextField bind={form.field.name} />
    </DialogForm>;
    ```
    - `confirm()` (`DialogFormConfirm`), run when the user confirms, gives a `DialogFormResult`: `{ ok: true }` (the
      dialog closes as confirmed), `{ ok: false }` (it stays, the focus on the form's first invalid field), `{ ok:
      false, error }` (it stays, with `error` as its note). The button spins meanwhile. One that throws: the dialog
      stays, the error is reported (`reportError`).
    - `dirty()`: with changes, a request to close asks first (the dialogs' discard question). Without it, the
      dialog's `confirmDiscard` decides, by the fields' values.
    - With one, `dialogs.form()` answers the dialog's attempts itself (for that the element's dialog is one of
      `formAttempts`, whose loop is the wrappers'), the dialog's form has `novalidate` (the form validates itself)
      and `guardClose`: the wrappers set both on the dialog's config, which the controller reads where it uses them.
  - No config of the dialogs: what a dialog is like is said per dialog (see "The dialogs"). The toasts' is
    `toasts.configure()`.
  - Tests: `src/test/react/overlays.browser.test.tsx`. Explorer: the page "Dialogs" (its view "Form component": `DialogForm`),
    the page "Toasts" and the page "Menus". A theme of a menu's own and own rendering have no React component, so only
    the Web Components show them.
- `MenuButton`: `variant`, `size`, `placement`, `disabled`, `chevronless`, `items` (a new array is a change; none: no items),
  `children` its content; `ref` the element. The React entry exports the menu's types too.
- `Button`: `type`, `variant`, `size`, `disabled`, `name`, `value` as properties, `form` as the attribute, `children` its content, `onClick` React's own (the
  click is composed); `ref` the element.
- The text field's props set the element's properties (in a layout effect, only those that changed; a prop that goes gets its
  default); `value` only when given (controlled), `defaultValue` for the start; `autoComplete` sets `autocomplete` (`'off'` when left out).
  `onChange(value)` on every `input`, `onBlur()` on `focusout`; `ref` the element. `TextField` also `clearable` and `startContent` (a
  `ReactNode`, rendered into the slot `start` in a `<span slot="start">`). `EmailField` and `PasswordField` have the
  same props without these two, `TextareaField` also `rows` and `maxRows`.

## Vue

`picoui/vue`: the components of React's entry and its hooks as composables (Vue's word; also named `use…`), with
Vue's conventions; `vue` is an optional peer.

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
  - An event's values for the app's listener (`events`, `values(element, event)`): read from the element, typed by
    its class, or from the event's detail; the same two arguments as the React hook's `events`.
- `v-model` on every field: `string`, `number | null`, `boolean`, `string[]` (the checkbox group); a choice field
  `string` (`''` for none), with `multiple` `string[]` (the types know which). Left out, the field keeps the user's
  value. On `input` for text and numbers, else on `change`. `Tabs`, `DatePicker`: `v-model`; `TreeView`: `v-model:selected`,
  `v-model:expanded`; `ListDetail`: `v-model:selected`, `v-model:list-width`; `SplitPanel`: `v-model:position`; `EventCalendar`: `v-model:events`, `:view`, `:date`, `:selected` (one event may report several
  models: `viewchange`).
- `@blur` (on `focusout`): the focus left the field or the group.
- `Option` and `BreadcrumbItem`: the option and the breadcrumb's item element as components, in the default slot of
  `SelectField`, `ComboField` and `Breadcrumb`, in place of `options` and `items` (see "The choice fields", "The
  breadcrumb").
- `@navigate`, `@back`, `@forward`, `@close`, `@action` get plain values (`(id, href)`), like React's `onNavigate`. They
  are props, not `emits`: the component knows whether there is a listener, and only then cancels the browser's own way.
- No `bind` (Vue has `v-bind="…"`) and no `defaultValue`.
- The slots are Vue's: each in a `<span slot>`, a row's (`actions`, `badges`, `end`) with `display: contents`.
- `VueContent`, what a dialog, a toast, a cell or a crumb takes: a text (the element's own), a component, a function that
  renders, a node of `h()`, a DOM node. A function is rendered by a component of its own (`RenderContent`), so the
  reactive state it reads renders only this place again.
- A component's element belongs to the `AppRoot` around the component in Vue's tree, also in a `<Teleport>`
  (`vue/provider.ts`: `providerKey`, `useProviderAssignment`; see "The provider").
- `AppRoot`: `i18n` (the adapter itself, also out of a `ref`), `theme`. Its dialogs and toasts are React's (see
  "React"); it renders their content through `<Teleport>`.
- `useDataTableController(options)`: the options, or a function (or a ref) of them, watched: the parts that are another
  value replace the table's, at once (`flush: 'sync'`), so a `reload()` right after a change loads from the new source.
  Cells, details and groups are rendered as functions: called once by the table (a text is its own), again by Vue.
- `useDataTableSelection(controller)`: the selected rows as a ref that follows the selection (a `shallowRef`, ended
  with the component's scope).
- `DataTable`'s slots `cell-<key>` (`{ row }`) render a column's cells, in place of its `render`. The component tells the
  controller which it has (internal, `cellSlotSetters`), so the composable needs not know them. The details, the groups, the
  filters and the editors are functions only.
- Tests: `src/test/vue/`. Explorer: every component's page with Vue as the stack (see "Pages written in Markdown").

## Lit

`picoui/lit`: what a Lit app needs beside the elements themselves, which work in its templates as they are; `lit` is an
optional peer. No components, no wrappers of the elements (`picoui/all`, `picoui/<element>` register them) and no
provider of its own (`<ui-app-root>`).

- `LitContent`: a template, a text or a number, a DOM node, or nothing (`null`, `undefined`, `false`).
- Templates as icons and items' content (`{ icon: html`…` }`; see "Icons and content"): importing the entry is enough,
  so an app that takes nothing else of it has `import 'picoui/lit'` (`sideEffects` names it).
- `DialogsController`, `ToastsController`: the main entry's, with the same names, arguments and methods, and
  `LitContent` in every place. Built on `createOverlays`, as the `AppRoot`s' are. A listener in a template has the host as
  its `this`, like in the host's own template. A place rendered again by `update()` with the same template keeps its elements.
- `createDataTableController`: the main entry's with `LitContent` (cells, details, group headers, own filters and
  editors, the titles). A template's content is a node of its own (`internal-lit-content-<n>`), new with each load; out of
  the document its directives are disconnected.
- `FormController`: the form validation (see "The form validation") for a Lit host, which renders again with each change.
  ```ts
  readonly #form = new FormController(this, schema, { onSubmit: (values) => save(values) });

  html`
    <form ${this.#form.props}>
      <ui-text-field label="Name" ${this.#form.field.name}></ui-text-field>
      <ui-button variant="primary">Save</ui-button>
    </form>
  `;
  ```
  - `props`: the directive for the `<form>` (`novalidate`, the submit). `field`: the fields, each the directive for its
    element and its `FieldBinding` in one (`FormControllerField`: `field.name.value`). The same objects for the
    controller's life.
  - `submitting`, `valid`, `formError`, `reset()`, `isDirty()`, `requestSubmit()`. The options count when it is made.
  - A submit that fails focuses the first bound field with a message, also by `requestSubmit()`: in a dialog, whose
    `process` or loop (`formAttempts`) asks the form (`nativeValidation: false`, `const { ok, error } = await
    form.requestSubmit()`). No `DialogForm`.
  - The language of its own message (`valueMissing`) is that of the fields' provider.
- `bind(binding)`: the directive for a field of another form engine, a `FieldBinding`. A `FormController`'s field is one
  by itself, with the same rules:
  - It sets only what the binding has; the rest is the template's (a `label`, the `options`, before or after it).
    Another field on the same element: what the new one leaves out is again as it was before the first.
  - A `FormController`'s field updates its element itself, so also in a dialog's content, which the host does not
    render again.
  - The property with the value by the element (`checked`; `values` for a list; else `value`), so also for the add-ons'
    fields; a file upload reports the results of its files. An element defined later is bound then.
- Lit's templates are not type-checked: `tsc` knows neither the tags nor the properties in them.
- Tests: `src/test/lit/`. Explorer: the home's module "Lit" (`src/explorer/home/lit.overview.md`); no stack of its own, as it has no
  components.

## Server rendering

Decided and built for the card and the breadcrumb; every other element still renders nothing on a server (or only
its children).

- The library loads without a DOM: every element extends `ElementBase` (`shared/element-base.ts`: the browser's
  `HTMLElement`, an empty class where there is none), and no module uses the DOM when it is loaded. So
  `picoui`, `picoui/react` and `picoui/vue` can be imported on a server; no element is made there. A test loads the
  React entry in plain Node (`src/test/react/ssr.server.test.tsx`).
- An element's view: `view` of its config (`component({ …, view })`), its tree from the props' values and a
  `ViewContext` (the theme, the adapter, the names of the slots with content), without an element. The element's
  render and its `view` call one function (the card's `cardView`, the breadcrumb's `breadcrumbView`), so a server's
  tree is the browser's first one.
- `serverMarkupOf(Class, props, context)` (`shared/component.ts`, internal): the element's shadow root as HTML,
  its styles in the theme (`themedCss`, a `<style data-server-style>`) and its view (`renderToString`);
  `undefined` for a class without a view.
- A React component on a server (`useUiElement`, its option `type`: the element's class): the element under the tag
  the browser gives first (`internal-card-1`: `createRegistry` without a registry), its props with an attribute as
  attributes, and its shadow root as a `<template shadowrootmode="open">` before its children (Declarative Shadow
  DOM: shown and styled before any script).
  - The view's props are the component's; one that the element gets in another form is given as the option
    `viewProps` (the breadcrumb's `items`: a label of React's is in the entry's slot).
  - The theme and the adapter there: React's context of the `AppRoot`s around it (`react/ui-config-context.ts`),
    the nearest one's, else the default theme and English; only read on a server, the browser asks the provider
    element.
  - The styles are in every element's template; one stylesheet per page (declarative adopted stylesheets) once
    the browsers have it.
- The takeover in the browser:
  - React: the parser took the template out of the element's children, so the browser's render has none, and the
    children match. The element has `suppressHydrationWarning`: the server's attributes of its props are no
    mismatch (the component sets them as properties).
  - The element: a shadow root that is there already is kept (not `attachShadow()`, which would empty it); its
    stylesheet is adopted and the server's `<style>` removed; its first render takes the server's elements over
    (`hydrate` of `shared/vdom/`: the same nodes; every prop of the first render is set, as the markup has no
    handlers and no properties; what differs is patched).
  - The hold: the server's element has the attribute `defer-hydration` (the Web Components Community Group's
    protocol, Lit's too). An element with a server's shadow root does not render while it has it: the class may be
    defined before the component ran, and its properties without an attribute (`items`) are still empty then, so
    a render would empty the server's markup. The component takes the attribute away after it set the properties
    (`useUiElement`'s layout effect), which renders. Every component class observes the attribute.
  - A slot of the server's markup has its content already and tells no change: an element that shows a part only
    with content in a slot reads its children at its first render (the card's header and footer).
- An icon (see "Icons and content") is an empty place in the server's markup: drawn once its element is defined.
- Not yet: the tag where `internal-<name>-1` is taken in the browser (a second copy of the library: React then renders
  that element anew); the roles of an element's internals in the server's markup; Vue; streaming and Server
  Components are not tested.
- Tests: `src/test/react/ssr.server.test.tsx` (plain Node; it writes `ssr/card.html`, the server's markup, as a
  file snapshot, and `ssr/breadcrumb.html`), `ssr.browser.test.tsx` (those files parsed and hydrated in Chromium:
  no mismatch, the same nodes, the hold),
  `src/test/components/shared/vdom/hydrate.test.ts`.

## Testing in an app

- `picoui/testing/jsdom` (`src/main/testing/jsdom.ts`): the setup file of an app's tests in jsdom
  (`setupFiles: ['picoui/testing/jsdom']`), and this package's own (`src/test/setup.ts` imports it, so every jsdom
  test here runs on what an app gets). Only side effects, no exports; it imports nothing, also no test library.
  - Stand-ins for what jsdom lacks, each only where jsdom has none: the validity of form association (no form, so
    no submit and no reset), `reportError`, `scrollIntoView`, `adoptedStyleSheets`, the popover API, modal dialogs,
    `URL.createObjectURL`, `ResizeObserver`, `matchMedia` (nothing matches), Web Animations (finished at once, the
    `finish` event in a microtask).
  - The popover: jsdom's stylesheet hides every `[popover]`, so a shown one is displayed inline, marked
    `data-popover-open`, and `matches(':popover-open')` is true for it (the elements ask that before they hide
    one). So a test library finds a select's options and a menu's items while they show, and only then. No top
    layer, no light dismiss.
  - A new browser API an element uses that jsdom lacks gets its stand-in there, in the same step.
- The elements' parts are in shadow roots, which Testing Library's queries do not enter: the docs name
  `shadow-dom-testing-library` (no dependency of the package; `getByShadowRole`, not `getByShadowLabelText`, which
  does not follow a `for` inside a shadow root), and a real browser (Playwright, Vitest's browser mode) for forms
  that submit natively, dialogs and layout.
- No harnesses (a test object per component): the tests speak to the elements as a user does, by role and name.
- Docs: `docs/testing.mdx`, which the explorer's home shows as its module "Testing" (see "Explorer").
  Its test there: `src/test/explorer/home.browser.test.ts`. Tests: `src/test/testing/jsdom.test.ts`, and
  `src/test/react/testing-recipe.test.tsx`: the docs' recipe as an app writes it (`shadow-dom-testing-library`,
  `@testing-library/user-event`: dev dependencies for this test only), with the limits the docs name.

## Stack

- TypeScript (strict), Vite (library mode), vanilla DOM, no runtime dependencies (Temporal for the date picker: Node 26
  or newer for its server rendering, `engines`); React an optional peer (`react` and `react-dom`: `/react`;
  `react-dom` for the portals of the dialogs' and toasts' content), Vue and Lit too (`vue`: `/vue`; `lit`: `/lit`).
- Tests: Vitest; jsdom (`npm test`; `setup.ts` is the entry `picoui/testing/jsdom`, see "Testing in an app": jsdom has no form association)
  and Chromium (`npm run test:browser`, `*.browser.test.ts`: the form's data, submit, reset, a disabled fieldset), and
  plain Node (`*.server.test.ts`: what needs no DOM); `npm test` runs `jsdom` and `server`.
- `npm run loc`: the lines of code per part (`scripts/loc.ts`, with `sloc`: tests, explorer, each field's folder, the
  provider, the registered entries, React, Vue, Lit; the library with and without those three), and a second table per component (its folder of `src/main/components/`; the
  parts inside `shared/` on their own); a table per sibling package with demo apps (found by its `demo-apps.ts`, as
  `npm run stats` finds it), a row per folder of its `src/`; `npm run loc:files`: per file. The
  script is checked by `tsconfig.scripts.json` (`npm run typecheck`).
- `npm run elements` (`scripts/elements.ts`): the reference of the elements, from their declarations in
  `src/main/api/elements/` (see "The elements' declarations"): `.generated/elements/custom-elements.json` (their
  Custom Elements Manifest) and `elements.md` (a table each of an element's properties, slots, parts and events).
  - The declarations are read by the Custom Elements Manifest analyzer (`declaredElements`): every declared class
    with a `@tagname`; its properties are the fields of its own declaration (not its methods, which the reference
    does not show yet, and not what its declared base gives it).
  - A prop's type there is its TypeScript type (`readonly MenuEntry[]`, `"horizontal" | "vertical"`), read with the
    compiler's API (`typescript/sync`; `elementTypes`): the type the tag has in `HTMLElementTagNameMap`, in the
    program of the entry `picoui/all`, so the real class's. An event's type likewise
    (`CustomEvent<PanelToggleDetail>`): the one its typed `addEventListener` gives a listener. A tag, a prop or an
    event without a type there ends the command with an error.
  - An alias's type has what it stands for beside its name (`type: { text: 'ButtonVariant', resolved: "'link' |
    …" }`), and a class `formAssociated: true` (not of the manifest's schema): the API side of the explorer shows both.
  - `react.json`: the React components of the entry `picoui/react` (`reactComponents`): its exported
    functions and constants with a capital name whose first parameter's type is named `…Props`; per component its
    TSDoc and its props (the declared type, from the prop's declaration: no `| undefined` of an optional one, an
    alias kept; whether it is optional; its TSDoc).
  - `vue.json`: the Vue components of the entry `picoui/vue` (`vueComponents`), likewise, from the types of
    their props, events and slots.
  - The script has no relative import and runs only as the command (`import.meta.main`), so its test imports its
    functions: `src/test/scripts/elements.test.ts` (`elementsManifest`, `elementsMarkdown`, `elementTypes`).
- `npm run stats` (`scripts/stats.ts`): the project's numbers, into `.generated/stats/stats.json`:
  see "The statistics".
- `npm run examples` (`scripts/examples.ts`): the explorer's pages written in Markdown, made into modules
  (`.generated/examples/`), see "Pages written in Markdown". Also the files the explorer's home shows as they
  are: the agent notes and the API's files (see "Explorer"). Run before `npm run dev`, `typecheck` (so `build`) and
  `test:browser`. `marked` (a dev dependency) renders the Markdown there, in Node, never in the browser.
- `vite.config.ts` resolves with the condition `source` (like `tsconfig.json`): the package's own name
  (`picoui/react`, in the examples) is its source, not `dist/`, so no element exists twice.
- `.npmrc`, `.editorconfig`, dprint (`dprint.json`) as in the other packages. License: MIT.

## Explorer

- `src/explorer/ui-explorer.ts` (`UiExplorer`, a light DOM element, exported and not registered; `main.ts` registers it as
  `<ui-explorer>`, the page's only content): this package's cockpit around a page per component, in the page's
  `<ui-app-root>` with the explorer's adapter, as high as the window.
  - `<ui-cockpit nav="top" start-page>`, with the default logo, and at the bar's end (its slot `end`, a muted text and a short vertical line before the
    stack switch) the package's version (`package.json`'s, as it is, also `-SNAPSHOT`): its items
    are the pages, in two groups (an entry with a menu each); the start page shows them as cards (an item's
    `description`). Each has an icon (`page-icons.ts`: `pageIcons`, the explorer's own line icons, by the page's id), and so has
    each group (`groupIcons`, by its name: the cockpit's `groups`) and each folder (`folderIcons`: its `folders`).
    - "Components": a page per component or per family of them (`componentPages`), each written in Markdown (see
      "Pages written in Markdown"), each in its folder in `src/explorer/components/`; in the menu in folders by what an app does with them, so the entry's menu has two panes:
      "Forms", "Actions", "Data", "Navigation", "Feedback", "App" and "Layout".
      - The packages beside this one may add pages (`explorer-pages.ts`; e.g. "Charts" of `pico-chartjs`, "Rich text editor"
        of `pico-tiptap`, "Upload manager" of `pico-upload-manager`)
        below the heading "Add-ons" (the folders' `section`): what is not picoui itself. Without any, it is not there.
        - Its folders are the explorer's (`add-on-categories.ts`: `visualization`, `files`, `editors`): a package
          names its `category`, so two for the same subject share a folder. None or an unknown one: "Other", the last
          one. Only folders with pages show.
        - Such a package has a file `explorer-pages.ts` that exports them as `explorerPages` (the type: `ExplorerPages`
          of `src/explorer/explorer-pages.ts`), found like the demo apps, so this package names none and depends on
          none.
        - Their Markdown is in that package's `src/explorer/<page>/`. `npm run examples` makes it into that package's
          own `.generated/examples/`: the examples resolve and are type-checked with its dependencies.
        - A page's playground: `playground` of its entry loads the element, always on a side of its own. It takes the
          controls from this explorer's folder (`playground/controls.ts`, a relative import): neither ships.
        - What an example needs of its own CSS is that package's too, imported by its `explorer-pages.ts`.
        - No reference and no decisions of theirs.
    - "Demo apps": the whole apps of the packages beside this one (`demo-apps.ts`); without any, the group is not there.
      - Each such package has a file `demo-apps.ts` that exports its apps as `demoApps` (the type: `DemoApp`). Vite finds
        the files (`import.meta.glob('../../../*/demo-apps.ts')`), so this package names none and depends on none.
        ```ts
        const demoApps = [{ id: 'board-manager', title: 'Board manager', description: '…', icon: 'url(…)', load }];
        ```
      - `load()` gives the app's custom element class, when its page is opened; registered as `<ui-<id>-demo>`.
      - An app's page is only its element (no sides, no navigation of the page), and the hash after its id is the app's
        own (`#board-manager/boards/b1`): the page neither chooses from it nor changes it.
      - A package's file may also export `demoLinks` (`DemoLink`): sites of their own, the last entries: no page, a link
        opened in a new tab and marked like an app that opens alone (below).
  - A demo app alone: with `?standalone` in the address, the hash's app is the whole page (`?standalone#<id>`),
    without the frame and the quick search, with the explorer's look settings; the page's title is the app's. For a
    window of its own. An app with `standalone: true` in `demo-apps.ts` is opened so, in a new tab, by its entry in
    the menu (marked by a badge, ↗) and in the quick search; typing its hash shows it in the explorer.
  - The router is the explorer's: the cockpit's `navigate` (only its own: the examples inside fire it too, and it bubbles)
    is canceled and the hash set (`pushState`); the hash's first segment is the page (`#inputs`; none: the start
    page), which sets `active`.
  - A page (`explorer-page.ts`: `createExplorerPage()`, a `<section>` in the cockpit's default slot, as high as the
    content) is made when it is shown, and closed when another page or the start page is (its React roots and Vue
    apps unmounted), with what was typed on it: one page at a time, also a demo app's.
    - Its navigation at its start edge: a sidebar as high as the page (this package's nav tree, the page's title in
      its slot `top`); beside it the page's two sides, "Examples" and "API" (the reference), of which one shows and
      scrolls, each of the explorer's stack. In a narrow window the navigation above them.
  - The start page: the explorer's home (`src/explorer/home/home.ts`, `createHome()`), in the cockpit's slot `start-page`:
    this package's app frame (no icon, no title, no breadcrumb: the top bar has the project's name and "Home") with a module per part: "Introduction" (`home/home.overview.md`: a text
    like a page's overview, its title the project's name and what it is; after its lead a hero, `home/hero.ts`: a made-up page of a record of the package's own elements (a page header, tabs, a form) in a frame like a window, a date picker over its corner; a picture: `inert` and hidden from assistive tech), "Getting started" (`home/getting-started.overview.md`: installing it and a first use per stack; an overview's file of its own, no page has its id)
    "Components" (every page as a card, this package's card button, by its folder, with a filter;
    made by the explorer, not the cockpit's cards),
    "Design tokens" (`home/design-tokens.ts`: every key of the theme the explorer has now, drawn, with its real value,
    the colors in both color schemes, and the custom property it reads; the keys and their descriptions from the
    declaration of `Theme` itself, whose keys so all have a TSDoc),
    "Texts" (`home/texts.ts`: every text of the namespace `ui`, a table per part of the package (by the keys'
    prefixes; a key without one is a field's), filtered by a search over the key and the message, with the number of texts above the tables ("303 texts",
    filtered "12 of 303 texts", and how many the language has no message for): a text's key, its
    default (the function of the master, `texts/en.ts`, and the date picker core's own, as they are written,
    highlighted) and below it its message in the chosen language, as it ships (MessageFormat 2); one language at a
    time, chosen in a select of the files of `locales/`, each loaded when chosen first, so a new file is a new
    language by itself; the hash `#home/texts/<language>`, English without one; the defaults written by
    `npm run examples` into `.generated/examples/text-sources.ts` (`textSourcesOf`), again when a master changes
    while the explorer runs; loaded when the module is shown first; not the add-ons' texts, which have namespaces of
    their own),
    "Testing" (the docs' page `docs/testing.mdx` itself, so one text for the documentation site and the explorer:
    `npm run examples` makes it an overview, its front matter's `title` the heading (`docsOverviews`,
    `docsMarkdown` of `scripts/examples.ts`); such a page is plain Markdown, an import or a component of the
    documentation site ends the command with an error; again when the file changes while the explorer runs), "Lit" (`home/lit.overview.md`: the entry `picoui/lit`, a live demo per part with its source, the custom elements of a
    Lit app; run when the module is shown first), "Specs" (`home/specs.ts`: the package's files of
    notes and the files that declare its API, in one list beside the chosen one, with its path, in their folders:
    "General" (the package's `AGENTS.md` and `CONVENTIONS.md`; not `CLAUDE.md`, which only includes them), then a
    folder per folder of the API as in the package (`src/main/api`, `src/main/react/api`, `src/main/vue/api`), its
    own files first, then a subfolder per folder of its own (`common`, `elements/badge`, `elements/data-table`, …),
    so an element's folder has its notes (`about.md`, first) beside its declaration, then "Internal" (the notes of
    the parts in `components/shared/`); each file by its name. A file of notes rendered (its title in the header), a
    source highlighted, with the lines' numbers (a CSS counter: not copied, not searched). The hash
    `#home/specs/<id>`: `package`, `conventions`, `internal/<part>/about`, else a file of the API's folders, whose
    first segment says what it declares, `elements`, `types`, `react` or `vue` (`#home/specs/elements/badge/about`,
    `#home/specs/elements/badge/badge-element`). A search above the list (`home/file-list.ts`, `createFileList()`):
    the files with every word typed, each with the number of places found, the words marked in the shown file by the
    CSS Custom Highlight API, Enter shows the first file. A name that refers to a declaration at the
    top of one of the API's files (also through an import) is a link to it, a declaration's name the place such a link
    leads to: the hash with the name after the file (`#home/specs/types/menu/MenuEntry`), scrolled into view and
    marked; found by the compiler's API (`apiLinksOf` of `scripts/examples.ts`: one program of the files, the
    symbol of each name), put in by Shiki's decorations; a link shows its declaration in a card at it (the type
    preview, `api/type-preview.ts`: the declaration's last TSDoc and its code, at most 16 lines; once the pointer
    rested 300 ms on it, at once with the keyboard's focus; it stays while the pointer is on the card, Escape or a
    press hides it; the previews written by `npm run examples` into `.generated/examples/api-previews.ts`, loaded
    with the first one); a file's header (its name, its path, its number of lines) stays while its content
    scrolls; Back and Forward are the home's app frame's (`back`, `forward`, set only while "Specs" is shown):
    steps in the browser's history (the frame's own, its events not canceled), each only while the entry it leads
    to is a place of the module too (the Navigation API's entries). Written by `npm run examples` into
    `.generated/examples/spec-files.ts` (`specNoteOf`, `apiFileOf`), again when one of the files changes while the
    explorer runs, so a new file shows by itself; loaded when the module is shown first; not
    `src/main/wrappers/api/` and not the date picker core's own `api/`),
    "Statistics" (`home/statistics.ts`; see "The statistics") and "MIT License" (`home/license.ts`: the package's `LICENSE` and
    `THIRD-PARTY-NOTICES.md` themselves, loaded as text, so the page never differs from what ships). The first module's hash is the explorer's own, another's `#home/<module>`
    (`#home/components`); the cockpit's "Home" leads to the first.
    - The decisions, a fourth side, the last ("Decisions", the hash's segment `decisions`): what was decided for the
      page's components, their `about.md` as they are (`decisions.ts`: the folders by the page's id, a section per
      file, its path in the package below its title; a page without an entry has none). Rendered by `npm run examples` (`scripts/examples.ts`: `decisionsHtml`,
      each heading a level lower; into `.generated/examples/decisions.ts`), again when a file changes while the
      explorer runs. A new component's folder is added to `decisions.ts`.
    - The overview, a third side that a page may have: what the component is for, the same for every stack.
      - A page has one when there is a file `<page>.overview.md` beside its Markdown
        (`src/explorer/components/date-picker/date-picker.overview.md`): text and live demos, no examples. `npm run examples`
        writes its HTML and its demos into `pages.ts` (`pageOverviews`).
      - Every component's overview shows the component in its first section: a live demo, or a playground
        where a demo of markup is not enough (the date picker's). A test checks it.
      - Its sections, each a `##`, in this order; one that has nothing to say is left out:
        - The title and a lead: what it is, one paragraph.
        - "Live demo": the component as a newcomer should first see it, with a few of its variants.
        - "Playground": one larger demo, without its source (see below), only where it stays in the text (the date
          picker's).
        - "When to use": a few cases, then "When not:" with what to use instead, linked.
        - "Features": a bullet per capability, each linked to its example (`#date-picker/limits`).
        - What is special about it, under its own name (the date picker's "Value").
        - "Keyboard": a table of the keys and what they do.
        - "Good to know": only what surprises.
      - The playground: a file `playground/playground.ts` in the page's folder (`src/explorer/components/<page>/playground/playground.ts`, found by
        `import.meta.glob`) exports it as `PagePlayground`, a light DOM custom element, not registered; loaded when
        the page is opened, registered as `<ui-<page>-playground>`, and shown where the text has the line
        `<!-- playground -->` (outside the text's width). What it needs more is in that folder too.
        Written once, on the custom elements.
        - Its controls above the component: `src/explorer/playground/controls.ts` (`createControls()`: a select
          per setting with a set of values, one checkbox group of the flags; `playground.css`), shared by every
          playground but the date picker's.
        - On a side of their own: the data table's, the toasts' (the controller's config, a button per type),
          the dialogs' (a dialog's type, surface, width and parts; its answer below), the file upload's (its
          attributes, limits, a failing upload, sample files to drop), the nav tree's and the cockpit's (their
          attributes and data; a navigation the playground follows, as an app's router would), the app frame's (its
          navigations, the window's width and what the app gives it), the event calendar's (its
          attributes, a made-up team's events with every feature an app adds,
          `playground/team-calendar.ts`, also the overview's live demo; a double click opens a dialog to edit an event,
          `playground/edit-dialog.ts`; what the element told last below it).
        - Tests: `src/test/explorer/playgrounds.browser.test.ts` (each mounts without an error, and a
          control per playground does what it says).
        - Without that line in the text, a side of its own, "Playground", right after the overview (an item; the
          hash `#data-table/playground`), the same for every stack: a complex component's playground,
          which needs the room. Its overview starts with a live demo and ends with a link to it.
      - A live demo: a code block ` ```html live ` in the text, with a ` ```ts live ` one right after it for an
        element that takes data or has events (the markup's script, as an example's: its `document` is the explorer's
        place, a relative import is one beside the `.md` file). It runs in an example's frame at its place
        (`runOverviewDemos()` of `react/example-page.tsx`), without its source: that is what the examples are for. A script marked ` ```ts live shown ` is shown below its demo, for
        a text that has no examples (the home's "Lit").
        Written once, on the custom elements: the stack switch changes the examples and the API, not the overview.
        A script becomes a module, `.generated/examples/<page>/overview.demo-<n>.setup.ts`, which `tsc` checks.
      - The side the page opens with, and the first of its navigation: a folder "Overview" of its sections (its
        `##` headings, which a choice scrolls to), an item with fewer than two. The page's own hash is the
        overview's (`#date-picker`), a section's has `overview` before it (`#date-picker/overview/keyboard`), and
        the examples always have a segment (`#date-picker/date`).
      - The data table's (`src/explorer/components/data-table/playground/playground.ts`, on its own side): one table with search, filters,
        details, editing and actions (`playground/controller.ts`, also the overview's live demo, there without
        controls), and above it a control per attribute of the element (`playground/data.ts`: a select per setting
        with a set of values, a checkbox per boolean one, and one for a limited height), so only of its look. Its
        controller stays the same: a control sets an attribute, and the page, the sort, the selection and the
        filters stay.
      - The date picker's (`src/explorer/components/date-picker/playground/playground.ts`): a playground of the date picker core itself
        (`shared/date-picker/`), with a control per property and one for the calendar system, this package's fields; its min. and max. date are
        fields that open that picker in a popover (`playground/popup-date-field.ts`); the German texts of
        `locales/de.json` through an adapter of its own (`playground/i18n.ts`), whose locale the page chooses; its
        theme the explorer's (the provider's, through `pickerThemeOf`; no theme control of its own), another theme a new
        picker with the value of the one before.
    - The stack (`stack.ts`: `currentStack()`, `chooseStack()`, `onStackChange()`): "Web Components" (the elements
      of `picoui/all`), "React" (the React components) or "Vue" (the Vue components), for every page at once:
      the examples and the reference of that stack. Chosen in the cockpit's top bar (its slot `end`: this package's radio group, segmented;
      shown with a component's page, not on the start page or an app's page); in the URL's query (`?stack=react`, `?stack=vue`, none
      for the custom elements: a link opens with it; replaced, no entry of the history). Another stack shows the same
      side at the same part, at its first one when it has no such part.
    - Each side has its icon, on its folder or its item (`contentIcons`): the examples' by the stack, angle brackets,
      React's or Vue's logo (Remix Icon's, Apache License 2.0); the reference an open book.
    - The API side (`api/api-reference.ts`, `ApiReference`, `<ui-api-reference page="…">`): generated from what the
      page's elements declare (the manifest of `npm run elements`, imported as JSON; `api/elements.ts`: the page's
      tags, `pageElements`, and an element's entry, `elementApi`). Per element a card (its tag, a heading on a page of
      several; its badges: "Form-associated" and its counts; its description), then a plain table each (`<table>`
      in a rounded frame, the header row sticky; a section heading with an icon of its kind and its count;
      `api-reference.css`, on the theme's values and tints mixed from them) of its
      properties (the attribute, "reflected", the type with what an alias stands for below it, the
      default), events (their types), slots and parts; empty ones left out. An alias of literals shows a chip per value.
      A name in a type that the API's files declare links to its declaration there (the home's "Specs"; the names
      and their files: `.generated/examples/api-declarations.ts`), the stack's own file first (React's
      `TableColumn` before the main entry's), with the type preview of the home's "Specs".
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
      (`src/test/explorer/api-reference.browser.test.ts`).
    - A side with parts is a folder of the navigation, its parts the folder's items; a side without parts an item,
      at its place among the folders.
    - A side's parts, read from its content (again whenever it changes: a React side renders later): its views
      (elements with `data-view`, named by `data-label`: one shows at a time; the examples), else its
      sections (its headings of level 2, `ui-heading[level="2"]`, which a choice scrolls to; fewer than two:
      no parts; the reference, the overview). The active item is the chosen one: it does not follow the scrolling.
    - A component's page: its examples of each stack (`<ui-example-page>`); without React and Vue
      examples a status view as theirs ("No React component yet").
  - The quick search (`<ui-quick-search>`, in the page's provider before the cockpit, so the first on the page: its
    Ctrl+K is the explorer's, also on a page whose examples have quick searches): opened by a box at the top bar's
    end too (its slot `end`, after the stack switch: a button that looks like a field without a frame, "Search" with
    the shortcut's keys); in the cockpit's narrow layout by its first action, a magnifier.
    - Its `items`: the home's modules ("Home"), then every page under its folder, an app under "Demo apps".
    - Dark, and hanging from the top bar in the middle (`appearance="dark"`; its `anchor` the home or the page the
      cockpit shows, set when it opens).
    - Its `recent`: the last five of these the user chose there, kept across visits in `localStorage`
      (`picoui-explorer-recent`), like the settings; not the examples, which only a text finds.
    - Its `load`: every example of every page (its name, its page's as the description; "Examples"), only for a
      typed text: all of them would be too many to show.
    - An entry's `href` is its hash, which the element opens itself (nobody cancels `select`); the router follows
      the hash's change.
  - No open items (`open`), so no taskbar: the explorer is for looking things up, not for working in several pages. The
    cockpit's page shows the taskbar ("Open items").
  - The hash's next segments are what is chosen on the page: `api` for that side, then the side's part; the first of
    each is left out (`#inputs`, `#inputs/textarea`, `#buttons/api`, `#data-table/groups`); the stack is the query's. A choice in
    a page's navigation is a new entry of the history; back, forward and a load choose from the hash; a choice in
    the cockpit keeps what the page had.
  - The settings, in the menu of a cockpit's action (a gear; `actions`), a section of radio items each (new
    items for each choice): the color scheme (`data-scheme`) and the theme (Default, Fluent UI style, Mantine style) with the fields' messages (below the field, in the flow:
    `errorPlacement`): the page's `<ui-app-root>`, so every page of the explorer, the
    dialogs and the toasts change in place. The React roots' `AppRoot`s have no props: they take the theme from the page's
    provider. Before the gear an action of its own, "Accent color" (a
    palette; its menu ten colors as radio items, violet at the start): `data-accent` on `<html>`, for which `explorer.css` sets the design language's `--ui-color-accent` (lighter
    on a dark ground); the default theme reads that token, so no new theme.
  - Both menus' choices are kept across visits in `localStorage` (`picoui-explorer-settings`, one JSON object), applied
    before the cockpit's first render; a missing or unknown value is the setting's start. Not in the URL, unlike the
    stack: they are the user's preferences, not part of a link.
  - No user in its bar: the explorer has no sign in.
- The themes "Fluent UI style" and "Mantine style" are the package's (`createFluentTheme()`, `createMantineTheme()`), here with
  their fallbacks. `ui-explorer.ts` (`applyTheme`) gives `<html>` each of the theme's values as a custom property, named
  like the stylesheets' placeholder of its key (`textColor`: `--ui-text-color`), for every theme: the explorer's CSS and
  the demo apps' read them, so the frame, the apps and the elements have one source; no tokens of the design language
  of their own. Choosing a theme also chooses its accent (Fluent UI and Mantine: "Blue", there
  their own one), which the accent menu may change then.
- The language: the explorer is English, without a switch. A page whose component has texts or formats of its own has a last example
  "In another language" (one per page; the date picker's before "Theme"): an app root of its own, always German.
- `i18n.ts`: `germanI18n`, the adapter of those examples, with the messages of `locales/` (its few lines render only the
  syntax they use; an app has its i18n library). `icons.ts` (`icons`,
  `icon()`): the line icons that the frame and the examples share.
- The explorer is the main app on this package: it uses its elements wherever one fits, so it needs little CSS of
  its own. Every heading is `<ui-heading>` (its size the theme's), also those `npm run examples` makes of the
  Markdown (a `#` is level 1, the decisions' a level lower); the explorer's CSS gives them only their room.
- The font: Inter (`@fontsource-variable/inter`, a dev dependency, imported by `main.ts`: part of the build), which
  the default theme names first (`fontFamily`). The library loads no font.
- `explorer.css`: the page (its color scheme, its font, `body`) and the explorer's frame, on the theme's values (above).
  No text of the explorer is selectable (`user-select: none` on `body`), except in the fields and
  the blocks of code (`pre`).
- `code-block.ts` (`CodeBlock`, `<ui-code-block>`, registered by `main.ts`): every block of code (an example's sources,
  each its own, the texts', a file of the "Specs") with a button that copies it, in its top end corner, in sight while
  the code scrolls. Without access to the clipboard it selects the code. `npm run examples` writes it around the
  Markdown's code blocks.
- `npm run dev` inside the package, or in the repository's root.
- `npm run build:explorer` (`vite.explorer.config.ts`): the explorer as a static site, for a server of files only
  (the repository's site, see the root's `AGENTS.md`), into `dist-explorer/` or the folder of `--outDir`, for the
  folder of `--base`. It routes by the hash and the query alone, so it works in any folder. No statistics there:
  only the development server gives them, and the built explorer does not ask.

### The statistics

- `npm run stats` (`scripts/stats.ts`) measures the project and writes one file,
  `.generated/stats/stats.json` (`Statistics`): the lines of code (the project's parts, the library's, a row
  per component's folder; counted by `sloc`), what the API has (from the files of `npm run elements`; React's hooks and Vue's composables: the built entries' exports named `use…`), the tests (their
  numbers in jsdom with Node, and in Chromium), their coverage (see below), the sizes of some built entries (each with every file of `dist/` it
  imports, as it ships and gzipped), the explorer's pages and examples, the texts and their languages, the runtime
  dependencies and the optional peer dependencies (`package.json`), the development dependencies of the package and
  the repository's root (the declared version and the installed one, from `node_modules`; what the project uses
  each for: `dependencyUses` of the script, a line per package, which a test checks against the `package.json`
  files).
  - It runs `npm run build` and every test itself, so it takes a few minutes; a failing build or test run writes
    nothing.
    - The tests of a duration are tried up to three times (`retry`): one slow try on a busy computer fails nothing.
    - A test run that breaks off without a failed test (the browser lost its connection) is made once more.
  - The coverage: what every test together (all three of Vitest's projects as one) ran of the library
    (`src/main/`), measured by V8 (`@vitest/coverage-v8`; `coverage` of `vite.config.ts`, so also `npx vitest run
    --coverage`, with a report to read in `.generated/coverage/`): its lines, branches and functions, summed by the
    library's parts and by component (`coverageStatistics`), the rows of the lines' tables.
    - Measured in a third run, not in the runs that count the tests: measuring slows the code down, so a test of
      a duration (the data table's cost of slots) fails there. That run's failures fail nothing; no report does.
- The home's module "Statistics" shows all of them only while they are up to date, by content, not by time:
  - The file has the fingerprint of the sources it was measured from (`sourceFingerprint`: a hash of the paths and
    contents of `src/`, `locales/`, `scripts/`, `package.json`, the Vite configs, the demo apps' packages and the root's `package.json` and lock file; not
    `node_modules`, `.generated`, `dist`).
  - The explorer's server (a plugin of `vite.config.ts`, `/__stats`) gives the file only while that
    fingerprint is the sources' as they are now (`shownStatistics`); a source changed while the command ran:
    nothing written.
  - Else it gives the quick ones (`quickStatistics`, a `QuickStatistics`): what needs no build and no test run
    (the lines, the API's numbers from the files of `npm run elements`, the explorer, the texts, the
    dependencies), counted from the sources as they are, once per change of them. The module then has no tests,
    no coverage, no sizes and no hooks, and says so in one line ("Run `npm run stats` for tests, coverage and
    sizes."). Nothing shown is of older sources.
  - The home asks at its start and whenever the window gets the focus; the module changes in place. Its
    hash: `#home/statistics` (without a server that gives statistics, the built explorer: the first module).
- The view (`statisticsHtml`): tiles of the main numbers (each with a line icon in the accent on a light ground of
  it, like the cards of the home's "Components"), then tables; a column of lines has a bar per row (one
  color, the accent; the number is beside it). No chart library.
  - The coverage is part of it, no module of its own: a tile (the lines', with the branches' below), a column of
    the lines' coverage in the library's and the components' tables (a dash where no line runs: types only), and a
    table of all three under "Tests".
- Tests: `src/test/scripts/stats.server.test.ts`, `src/test/explorer/statistics.test.ts`.

### Pages written in Markdown

The examples of every component's page as one file, `src/explorer/components/<page>/<page>.md` (its name is the page's id, and so
is its folder's, with everything of the page: its overview, its data, its playground): the text, and small named examples
of the three stacks beside each other.

- An example shows one thing, with as little else as it needs; it has no settings to switch, another setting is another
  example. The stacks show the same content, with the same names, values and results.
- The controls in an example are this package's elements (`<ui-button>`, `<ui-select-field>`), never native ones, except
  the triggers of a menu with own rendering (elements of the client).
- An object literal in an example's code (and in an overview's live demo) has one property per line when it has three
  or more, when its line would be 80 characters or more on one line, or when it has another object literal inside
  (one pair of braces per line); also the rows of a list (then a row per line). Each one inside by the same rule.
  In a JSX tag's attribute, the tag's attributes go one per line first (as dprint writes them), then the object by
  its own line; a tag with one attribute stays as it is.
  ```ts
  dialogs.form({
    title: 'New person',
    content: PersonFields,
    buttons: {
      later: { text: 'Ask later', variant: 'link' },
    },
  });
  ```
- `# …` is the page's title, the introduction below it. Each `## …` starts a view: an item of the page's navigation,
  one shown at a time, the title and the introduction above each. Two views of one name are an error.
- An example: a code block ` ```html example `, then ` ```tsx example ` and ` ```vue example ` (without
  `example` a block is only shown). The page runs the one of the explorer's stack and shows its source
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
  - A React or Vue example with an `AppRoot` of its own gets none around it.
  - A relative import (`./data.js`) is one beside the `.md` file. Data goes there when it is long or in several
    examples; the first example has its data inline, so the source shows its shape. A made-up server is `server.ts`.
  - What an example needs of the app's own look is a class named in its source (`app-…`), styled in
    `example-page.css`: nothing styled that the source does not show.
- The texts are shared by the stacks: they name what both have (`badges`), not a slot or a prop.
- `scripts/examples.ts` writes `pages.ts` (`examplePages`: the texts as HTML, the sources), a `.tsx` file per React
  example, a `.setup.ts` file per script (`tsc` checks both) and a `.vue` file per Vue component. Their types: `src/explorer/example-block.ts`. While `npm run dev` runs, a plugin of `vite.config.ts` does it again for a changed
  `.md` file.
- The sources and the text's code blocks have their syntax highlighted there too (`highlight()`: Shiki, a dev
  dependency; the themes `github-light` and `github-dark` by `light-dark()`, so they follow the color scheme): the
  browser gets HTML, no highlighter.
- `src/explorer/react/example-page.tsx` (`ExamplePage`, `<ui-example-page page="…" stack="…">`): the page; a React root or a Vue app
  (`src/explorer/vue/mount-vue-example.ts`) per example, inside an `AppRoot` without props. `hasExamples(page, stack)`: whether a page has any of
  that stack.
- Tests: `src/test/scripts/examples.test.ts`, `src/test/explorer/example-page.browser.test.ts` (every example of every
  page runs in all three stacks, the Vue ones without a warning of Vue's; every page's overview shows its component).
- `@vitejs/plugin-vue` is for the explorer and the tests only: the library has no `.vue` file.

## Later

- The tree view, what it does not have yet:
  - Type-ahead (a typed letter moves to the next node that starts with it), `*` (expands the siblings).
  - The children of a node loaded when it is expanded first (a large tree), with its loading and error state.
  - A ⋯ button of a node's menu, like the nav tree's items.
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
- The nav tree: inline actions of a row (a menu's entries as icon buttons before the ⋯), when an app needs them.
- The data table: selecting text inside one cell only; browser tests (the sticky columns, dragging rows, resizing
  columns, the tooltip); TSDoc for all of its API types.
