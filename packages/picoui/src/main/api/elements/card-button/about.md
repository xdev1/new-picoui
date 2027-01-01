# The card button

- `CardButtonElement` (`<ui-card-button>`): a card that is one button: an icon, a title (`heading`) and a description
  (`description`, at most two lines, the rest cut), e.g. a way into a part of an app: the entries of a start page, the
  subjects of an administration. Rendered with `shared/vdom/` (JSX).
- An element of its own, not a mode of the card: a button holds no controls, and the card's slots (`actions`,
  `footer`) and its free content are for exactly those. Its content is fixed, so every card button looks alike.
- The slot `icon`: on a light ground of the accent, in the accent; an `<svg>` or `<img>` there has the icons' size
  (`1.25em`), anything else (a framework's icon in its wrapper) brings its own. Without one, the heading's initials
  (of its first two words, `shared/initials.ts`) in a frame.
- The slot `end`: at the end of the heading's line, e.g. a badge with a count. Nothing to click: it is in the button.
- `href` (an attribute, reflected): a click fires the cancelable `navigate` (`CardButtonNavigateDetail`: `href`;
  bubbling, composed): a router cancels it and navigates itself, else the page is opened by script
  (`location.assign()`). A button, not a link (see "The nav tree"). Without an `href` a plain button: the app listens
  to `click`, and there is no `navigate`.
- `disabled` (a boolean attribute, reflected): no click (also not one on its slotted content), no focus, dimmed.
- A native `<button type="button">` in the shadow root (`delegatesFocus`, the part `card-button`), named by the
  heading; the description and the slot `end` describe it (`aria-labelledby`, `aria-describedby`, ids of the same
  shadow root). The icon is decoration.
- A block that fills its container (`height: 100%`): in a grid's row the card buttons are as high as the highest. The
  grid is the app's (`<ui-grid>`).
- The look from the package's theme, no keys of its own: `fieldBackgroundColor`, a frame in `dividerColor`,
  `popupBorderRadius`; under the pointer the frame in the accent with a small shadow (none with reduced motion); the
  button's focus ring. The heading in `fontSize`, bold; the description muted in `smallFontSize`. Parts:
  `card-button`, `icon`, `heading`, `description`. No texts.
- Not in it: a menu of its own (⋯), a selected state, a picture on top, free content, until a page needs them.
- React: `CardButton` (`heading`, `description`, `href`, `disabled`; `icon`: a `ReactNode` in a `<span slot>`,
  `endContent` by `rowSlot`; `onNavigate(href)`: the app's router, with it the element's `navigate` is canceled;
  `onClick` React's own; `ref`); on the server nothing. Vue: `CardButton`, its slots `icon` and `end`, `@navigate`.
- Tests: `src/test/components/card-button/` (`card-button.test.ts`; `card-button.browser.test.ts`: the height in a
  grid, the focus), `src/test/react/card-button.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page "Card
  button" in "Navigation" (`src/explorer/components/card-button/card-button.md`, see "Pages written in Markdown").
