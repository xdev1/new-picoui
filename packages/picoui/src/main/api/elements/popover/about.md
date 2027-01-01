# The popover

- `PopoverElement` (`<ui-popover>`): a surface with content of the app's (the slot `content`: a few fields, a text
  with a link) at its trigger: the first element of its content that is not in that slot. No box of its own
  (`display: contents`), like the tooltip. Content with controls: a tooltip is text only, a menu items only, a dialog
  modal.
- `open` (a boolean attribute, reflected): whether it is shown; the app sets it to open it, and to close it from its
  content ("Apply"). `label` (an attribute, reflected): the surface's name for assistive tech.
- A click on the trigger opens and closes it (Enter and Space are clicks). Escape, a press outside and another
  popover close it: the browser's (`popover="auto"`), the focus back on the trigger. Closed when disconnected.
- `toggle` (a plain `Event`, not bubbling): after each opening and closing, by the user or the app; the app reads
  `open`, which is right before the event already (set as the browser starts to show or hide).
- Shown with the trigger as its source (`showPopover({ source })`): the trigger is the popover's implicit anchor, its
  content next in the Tab order after the trigger, and a press on the trigger not one "outside".
  - A trigger without a box (a tooltip around a button) cannot be an anchor: the trigger is then the first element
    in it, as deep as it takes.
- Placed by CSS anchor positioning: below the trigger from its start edge, above it or from its end edge where there
  is no room; gone with a trigger scrolled out of view. At most the window, less `1em`; taller content scrolls.
- The content stays in the app's DOM (a slot): its CSS reaches it, and its fields belong to a form around the
  popover. A field's own popup in it (a select's list, a date field's calendar) is content of the popover, so
  choosing in it closes nothing.
- For assistive tech: the surface a `role="dialog"` (not modal), named by `label`; the trigger gets
  `aria-haspopup="dialog"` and `aria-expanded` (this package's button hands both on to its inner button), never
  over an attribute the app set, taken back when the trigger changes and when disconnected.
- The look from the package's theme, no keys of its own: `backgroundColor`, a frame in `dividerColor`,
  `popupBorderRadius`, `popupBoxShadow`, the padding `1em`; the content has the host's text size
  (`largeFontSize`). The part `base`: the surface. No texts.
- Not in it: opening on hover, an arrow, a backdrop, a `placement`, a sheet on a phone, until a page needs them.
- React: `Popover` (`open` controlled only when given, `onToggle(open)`, `label`, `content`: a `ReactNode` in a
  `<span slot="content">`, `children` the trigger, `ref`); on the server only its children. Vue: `Popover`,
  `v-model:open`, its slot `content`.
- Tests: `src/test/components/popover/` (`popover.test.ts`; `popover.browser.test.ts`: opening, closing, the
  placement, a field's popup in it), `src/test/react/popover.test.tsx`, `src/test/vue/elements.test.ts`. Explorer:
  the page "Popover" in "Actions" (`src/explorer/components/popover/popover.md`, see "Pages written in Markdown").
