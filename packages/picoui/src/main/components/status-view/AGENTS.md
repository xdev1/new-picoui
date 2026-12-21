# The status view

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
- Tests: `src/test/components/status-view/status-view.test.ts`, `src/test/react/app-frame-family.test.tsx`. Explorer: the page "Status view"
  (`src/explorer/components/status-view/status-view.md`, see "Pages written in Markdown").
