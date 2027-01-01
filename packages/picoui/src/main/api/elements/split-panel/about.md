# The split panel

- `SplitPanelElement` (`<ui-split-panel>`): two panes (the slots `start` and `end`) with a divider between them,
  which the user drags to give one of them more room: a tree beside a table, a list beside its content. Rendered
  with `shared/vdom/` (JSX).
- `orientation` (`SplitPanelOrientation`, reflected): `horizontal` (the default) the panes side by side, `vertical`
  one above the other. An invalid attribute is the default, an invalid property throws a `RangeError`.
- `position` (an attribute, reflected; `50%` by default): the size of the primary pane, a CSS length (`cssLength`:
  `15em`, `30%`, `240px`); the other pane has the rest. `primary` (`SplitPanelPane`: `start` the default, `end`):
  which pane that is, so the one that keeps its size when the element gets another one.
  - `min`, `max` (CSS lengths, `''`: none): the primary pane's limits; never outside the element.
  - A grid of three tracks, set inline (only known at run time): `clamp(min, position, max) auto minmax(0, 1fr)`.
    So the browser keeps the limits, also while the element's size changes; no script on a resize.
  - An invalid attribute is the default, an invalid property throws a `RangeError`.
- The user's moves set `position`, in the unit it has (`em`, `rem`, `%`, `px`; a `calc()` and any other unit:
  `px`), so a pane sized in `em` still follows the text size and one in `%` the element's.
  - A drag (the pointer captured; the divider keeps its place under the pointer), in a `vertical` one up and down.
  - Keys on the divider: the arrows of the orientation by `1em`, with Shift by `5em` (left and right swapped
    right-to-left), Home and End to the limits.
  - A double click puts it back to the position the app set last.
  - `input` with each step, `change` when the move is over (plain `Event`s, not bubbling: a field's in a pane
    do bubble through; the app reads `position`). A position set by the app fires none.
  - The element stores nothing: an app that remembers the position keeps it on `change` and sets it.
- `disabled` (reflected): only a line, no dragging, no tab stop.
- The divider: a line of `1px` in `dividerColor` (a border, so of whole device pixels at every zoom), the part
  `divider`; what is grabbed is wider (`0.5em`, on a touch
  screen `2.75em`), over the panes' edges. In the accent while under the pointer, focused or dragged.
  - For assistive tech a `role="separator"` with the primary pane's share as its value (`aria-valuenow`, 0 to
    100), named by `label`, else the text `splitPanelResize` ("Resize").
- A pane (the part `pane`) scrolls on its own (`overscroll-behavior: none`). No font size of the element's own, like
  the layout elements: its `em` are the text's around it.
- As high as the app says (a `height`, a flex or grid item): the panes fill it. Without one, as high as its content.
- A narrow place: `singleBelow` (`single-below`, a CSS length, `''`: never): below that size of the element (its
  width, `vertical` its height; a `ResizeObserver`) only one pane shows, without the divider: `shown`
  (`SplitPanelPane`, `end` by default), which the app sets, e.g. with a choice in the other pane and its own way
  back. `single` (read only) says so, `toggle` (a plain `Event`, not bubbling) when it changes.
  - The hidden pane stays in the DOM (`hidden`): its content keeps its state.
- The look from the package's theme, no keys of its own.
- Not in it: snap points, a pane collapsed by its divider, a divider with content of the app's, more than two
  panes (a split panel in a pane), until a page needs them.
- React: `SplitPanel` (`startContent`, `endContent`: a `ReactNode` each, by `rowSlot`, so the app's content is the
  pane's own child and may fill it; `position` controlled only when given; `onInput(position)`, `onChange(position)`,
  `onToggle(single)`; the other props as properties; `ref`); on the server nothing. Vue: `SplitPanel`,
  `v-model:position`, `@change`, `@toggle`, its slots `start` and `end`.
- Tests: `src/test/components/split-panel/` (`split-panel.test.ts`; `split-panel.browser.test.ts`: the sizes, the
  drag, the keys, the narrow place), `src/test/react/split-panel.test.tsx`, `src/test/vue/elements.test.ts`.
  Explorer: the page "Split panel" in "Layout" (`src/explorer/components/split-panel/split-panel.md`, see "Pages
  written in Markdown").
