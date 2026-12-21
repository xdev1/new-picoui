# The tooltip

- `TooltipElement` (`<ui-tooltip>`): a short text (`text`, an attribute, reflected; `''`: no tooltip) about its
  content, the trigger: the first element in it. No box of its own (`display: contents`), like the context menu.
  Text only: no content of the app's, nothing to click.
- Shown once the pointer rested 300 ms on the trigger (not a touch: it has no hover), and at once with the keyboard's
  focus (`:focus-visible`; a click's focus shows nothing). Hidden when the pointer or the focus leaves, on a press,
  on Escape, with an empty text and when disconnected.
  - Not while the trigger shows a popup of its own (a menu button's open menu; the trigger, or the control in its
    shadow root, has `aria-expanded="true"`), and hidden by the click or key that opens it: the tooltip would lie
    beside the popup. The data table's own tips likewise (`shared/elements.ts`: `hasOpenPopup`).
  - The pointer may move onto the tooltip, which stays (WCAG 1.4.13): its gap to the trigger is its own transparent
    padding, so the pointer never leaves the element on the way.
- For assistive tech the text is on the trigger, as an attribute; the popup is `aria-hidden` (an id in the shadow
  root cannot be the target of the trigger's `aria-describedby`):
  - A trigger without a name (no `aria-label`, no `aria-labelledby`, no text) gets it as its `aria-label`: an
    icon-only button needs none of its own.
  - Any other as its `aria-description`; not when its `aria-label` is the same text.
  - Never over an attribute the app set; taken back when the text or the trigger changes and when disconnected.
- The popup: a `popover="manual"` in the top layer, placed by CSS anchor positioning: centered above the trigger,
  below where there is no room (`position-try-fallbacks: flip-block`), inside the window, gone with a trigger
  scrolled out of view. The anchor's name is the shadow tree's own, set through `::slotted(*)`: an `anchor-name` the
  app gives the trigger itself wins, and the tooltip is not placed then.
- The look: the data table's tooltip (the theme's text and background colors swapped, the small text size), at most
  `20em` wide, a longer text wraps. No theme keys of its own, no texts. The part `tooltip`.
- A line break in `text` (`\n`) starts a new line (`white-space: pre-line`); the trigger's attribute has the text in
  one line, a space for each break.
- No `placement`, no delay to set, no arrow until a page needs them.
- React and Vue: `Tooltip` (`text`, the trigger as its children; React's `ref`); React's on the server only its
  children.
- Tests: `src/test/components/tooltip/` (`tooltip.test.ts`; `tooltip.browser.test.ts`: the placement),
  `src/test/react/tooltip.test.tsx`. Explorer: the page "Tooltip" in "Feedback" (`src/explorer/components/tooltip/tooltip.md`, see
  "Pages written in Markdown").
