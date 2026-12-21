# The card

- `CardElement` (`<ui-card>`): a surface with a frame for content that belongs together. Its content is the default
  slot (the part `body`); above it a header (the part `header`) of its heading (`heading`, an attribute, reflected;
  the part `heading`) and its actions at the end (the slot `actions`: a small button, a badge); below it a footer
  after a line (the slot `footer`, the part `footer`). The header only with a heading or actions, the footer only
  with content. Rendered with `shared/vdom/` (JSX).
- Only a container: no click of the whole card, no `href`, nothing to select. A card to click (an icon, a title, a
  description, the whole a button, like the cockpit's start page's) is another element, not this one.
- A block as wide as its container (a grid's track, a `max-width` of the app's); its surface fills the host's height
  (`height: 100%`), so cards in a grid's row are as high as the highest, the footer at the bottom.
- With a heading a group for assistive tech (`role="group"` of its internals), named by it; without one, no role.
  The heading is a text, not a heading of the page's outline: the card does not know its level.
- The look from the package's theme, no keys of its own: `backgroundColor`, a frame in `dividerColor`,
  `popupBorderRadius`, no shadow; the padding `1em`, the heading bold in the host's text size. The content has the
  host's text size (`largeFontSize`). The part `card` is the surface. No texts.
- Not in it: variants (a shadow, no frame), a padding to set (content to the card's edge, e.g. a table), a
  subheading, an image on top, a collapsible body, until a page needs them.
- React: `Card` (`heading`, `actions` by `rowSlot`, `footer`: a `ReactNode` in a `<span slot="footer">`,
  `children`, `ref`); a server renders the card itself, its shadow root as markup (the package's "Server
  rendering"; its view is `cardView`). Vue: `Card`, its slots `actions` and `footer`.
- Tests: `src/test/components/card/` (`card.test.ts`; `card.browser.test.ts`: the frame, the footer's place),
  `src/test/react/card.test.tsx`, `ssr.server.test.tsx` and `ssr.browser.test.tsx` (a server's markup),
  `src/test/vue/elements.test.ts`. Explorer: the page "Card" in "Layout" (`src/explorer/components/card/card.md`, see "Pages
  written in Markdown").
