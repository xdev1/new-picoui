# The quick search

- `QuickSearchElement` (`<ui-quick-search>`): a modal `<dialog>` with a field and the entries that fit the typed
  text: an app's pages, records, commands. Opened by a key or by the app. Rendered with `shared/vdom/` (JSX).
- An element of its own, which no other element knows: not a part of the cockpit. An app opens it from a button of
  its own, in a cockpit from one of its `actions` (`pinned: true`: in the head line of the narrow layout too); the
  quick search takes the cockpit's `items` as they are (`QuickSearchItem` has the fields of `NavTreeItem` it needs).
- No box and no button of its own (`display: contents`): only its dialog shows, in the top layer, in the upper part
  of the window (`36em` wide, `12vh` from the top; across a window narrower than `37.5em`). The focus goes back to
  where it was when it closes (the dialog's).
- `open` (a boolean attribute, reflected): whether it is shown; the app sets it. Escape, a click on the backdrop and
  a choice close it. `toggle` (a plain `Event`, not bubbling) after each opening and closing, like the popover's.
  It opens empty each time; closed when disconnected.
- Its entries, from two sources:
  - `items` (`QuickSearchItem`: `id`, `label`, `description?`, `icon?`, `group?`, `href?`, `onSelect?`): a fixed list
    the element searches itself. Without a text all of them; with one, those with every typed word in their label,
    description or group, ordered by how the label fits (`shared/search.ts`: `rankOf`), the app's order among
    equals.
  - `load` (`QuickSearchLoader | null`: `(query, signal)`, like the autocomplete field's; it may answer at once):
    more entries for the typed text, shown after the items'. The source filters and orders them. Asked 200 ms after
    the last typed letter, not for an empty text; the request of an older text is aborted (also by closing), what
    was loaded stays until the new entries come. A failed load: a line in the danger color, the error logged
    (`console.error`: it is the developer's).
- `recent` (a property: the ids of entries of `items`, the newest first; `[]` by default): while nothing is typed,
  these entries are the first section, "Recent" (`quickSearchRecent`), in the given order, and not among the others;
  with a text it does nothing. An id of no item is not shown (so not an entry of `load`: the element would not have
  its label). The list is the app's, like the cockpit's `open`: it adds an id on `select` and keeps it where it
  wants; the element stores nothing.
- The sections: per source, an entry's `group` is its heading, the groups in the order they first appear (with a
  text: the group of the best match first). The entries without a group have no heading: first while nothing is
  typed, else a line in the heading's place.
- The typed words are marked in the labels (`<mark>`: the accent, stronger; `markedRanges`).
- A choice (Enter, a click): the dialog closes first, then the entry's `onSelect` is called; without one the
  cancelable `select` fires (`QuickSearchSelectDetail`: `id`, `href?`; bubbling, composed), and the entry's `href`
  is opened by script (`location.assign()`) unless a router canceled it, like the navigation elements' `navigate`.
- `shortcut` (an attribute, reflected; `Mod+K` by default): the key that opens and closes it, anywhere on the page
  (a `keydown` listener on the document while connected). `quick-search/shortcut.ts`, no DOM.
  - The format: the modifiers `Mod` (⌘ on a Mac, else Ctrl), `Ctrl`, `Alt`, `Shift`, `Meta` and one key (a sign, or
    the name `KeyboardEvent.key` has: `F2`, `Enter`; also `Space`, `Esc`, `Plus`), joined by `+`, in any case;
    `''`: none. Stored in one spelling (`shift + mod + p`: `Mod+Shift+P`). An invalid attribute is the default, an
    invalid property throws a `RangeError`.
  - Shift counts for letters and named keys only: a sign may need it on a keyboard (`/` on a German one).
  - Not taken: a key the app canceled already (`defaultPrevented`: so an app switches it off or uses it otherwise),
    a held key's repeats, a key without Ctrl, Alt or ⌘ while the user types (an input, a textarea, a select,
    editable content), and all while the element is in a part of the page that is not shown (an empty element in
    its shadow root tells, by `checkVisibility()`).
  - It cancels the key it takes, so of several quick searches with one shortcut the first in the document opens.
  - `shortcutLabel` (read only): the shortcut as its keys show it, for the app's button or tooltip: `Ctrl K`,
    `Ctrl Shift P`, on a Mac `⌘K`, `⇧⌘P`; the modifiers' names are texts (German: `Strg K`).
- `anchor` (a property: an element, `null` by default): the dialog opens over it, at its top edge and centered in
  its width (an app's content below its top bar: the dialog hangs from the bar, without round corners there).
  Measured after each render while open and when the window's size changes, set inline (`margin-top`, `left`,
  `right`; the entries' room below that edge). The app gives an element it owns: no element here knows another's
  inside.
- `appearance` (`QuickSearchAppearance`, an attribute, reflected): `default`, or `dark`: dark in every color scheme
  (`color-scheme: dark` on the theme's `darkBackgroundColor`), like the top bar's menus. An invalid attribute is the
  default, an invalid property throws a `RangeError`.
- `placeholder` and `label` (attributes, reflected): the field's placeholder and the dialog's name for assistive
  tech; `''`: the texts `quickSearchPlaceholder` ("Search…") and `quickSearchLabel` ("Search").
- The field is a native `<input>` of its own with `role="combobox"` (like the choice fields' input): the focus stays
  in it, the highlighted entry is its `aria-activedescendant` (the list a `listbox` in the same shadow root, a
  section a `group` named by its heading). The first entry is highlighted, so Enter opens the best match.
- Keys: Up and Down move around the ends, Page Up and Page Down by ten, Enter chooses, Escape closes (the dialog's).
  A pointer over an entry highlights it; a press there keeps the focus in the field.
- Below the list one line: the status (`role="status"`: "Loading…", "No matches", the failed load, else the number
  of entries) and, with a keyboard and room for them, what the keys do (hidden from assistive tech).
- The look from the package's theme, no keys of its own: the dialog `backgroundColor`, a frame in `dividerColor`,
  `popupBorderRadius`, `popupBoxShadow`; the highlighted entry on `hoverBackgroundColor`; the icons in the accent;
  the focus ring on the field's row, inside the frame. It fades in with a small move down (none with reduced
  motion). The parts: `base` (the dialog), `input`, `list`, `heading`, `option`, `status`, `footer`.
- Texts: `quickSearchLabel`, `quickSearchPlaceholder`, `quickSearchRecent`, `quickSearchLoading`, `quickSearchNoMatches`,
  `quickSearchLoadError`, `quickSearchCount` (`{ count }`), `quickSearchHintMove`, `quickSearchHintSelect`,
  `quickSearchHintClose`, `quickSearchKeyCtrl`, `quickSearchKeyAlt`, `quickSearchKeyShift`.
- The search itself (`shared/search.ts`, internal, no DOM: `searchWords`, `matchesWords`, `rankOf`,
  `markedRanges`) is the cockpit's start page's too: the same text finds the same entries in both.
- React: `QuickSearch` (`items`, `load`, `recent`, `shortcut`, `placeholder`, `label`, `anchor`, `appearance`; `open` controlled only when given,
  `onToggle(open)`; `onSelect(id, href)`: the app's router, with it the element's `select` is canceled; `ref`); on
  the server nothing. Vue: `QuickSearch`, `v-model:open`, `@select`.
- Tests: `src/test/components/quick-search/` (`quick-search.test.ts`, `shortcut.test.ts`;
  `quick-search.browser.test.ts`: the modal dialog, the focus, a hidden part of the page),
  `src/test/components/shared/search.test.ts`, `src/test/react/quick-search.test.tsx`,
  `src/test/vue/elements.test.ts`. Explorer: the page "Quick search" in "Navigation"
  (`src/explorer/components/quick-search/quick-search.md`, see "Pages written in Markdown"; its `data.ts`, its made-up server
  `server.ts`).
