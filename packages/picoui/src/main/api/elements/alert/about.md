# The alert

- `AlertElement` (`<ui-alert>`): a message in the page's flow, about what is shown: a record's state, why something
  is not possible, what went wrong. It stays until the app takes it away; a message that goes by itself is a toast,
  one that asks for an answer a dialog.
- Its content is the message (the default slot: a text, links; the part `content`); above it a short heading
  (`heading`, an attribute, reflected; the part `heading`, bold); before both the tone's icon (the part `icon`); at
  its end its actions (the slot `actions`: a small button). Rendered with `shared/vdom/` (JSX).
- `tone` (`AlertTone`, an attribute, reflected): `info` (the default, the accent), `success`, `warning` (fixed, the
  design language's status colors, the badge's), `danger` (the danger color). An invalid attribute is the default,
  an invalid property throws a `RangeError`. No `neutral`: a message without a tone is a text.
- The look from the package's theme, no keys of its own: a frame and a light ground mixed from the tone's color and
  `backgroundColor`, the icon in the tone's color, the texts in `textColor` and `fontSize`, `popupBorderRadius`.
  The box has the tone's color as its `color`, which the frame, the ground and the icon take: a tone is one rule.
  The part `alert` is the box.
- The icons: Tabler's `info-circle`, `circle-check`, `alert-triangle`, `alert-circle` (and `x`, the close button's),
  each a CSS image drawn as a mask. Decorative (`aria-hidden`): the message says what the tone means, not the color or the icon alone.
- `banner` (a boolean attribute, reflected): a strip across its container, no frame around it and no round corners,
  only a line below it: a message of the whole page or app ("Maintenance today from 6 pm"). The app places it, e.g.
  above its cockpit in a column whose rest the cockpit fills; the cockpit has no slot for it.
- `closable` (a boolean attribute, reflected): a close button at its end, after the actions (the part `close`: this
  package's subtle button with only an ×, `internal-alert-button-<n>`, named by the text `alertClose`). A click
  fires the cancelable `close` (a plain `Event`; not bubbling, like a dialog's `close`: the cockpit around it has a
  `close` of its own); not canceled, the alert hides itself (its `hidden`), so markup alone works. An app that
  remembers what was closed listens to `close`. An alert the app hides fires nothing.
- For assistive tech (the role of its internals): `warning` and `danger` are `alert` (announced at once when it
  appears), `info` and `success` are `status` (politely). Texts: `alertClose`.
- Not in it: remembering a closed alert across visits (the app's), an icon of the app's or none, a `neutral` tone,
  a variant filled in the tone's color, until a page needs them.
- React: `Alert` (`tone`, `heading`, `banner`, `closable`, `actions` by `rowSlot`, `children`, `onClose()`, `ref`);
  on the server only its children. Vue: `Alert`, its slot `actions`, `@close`.
- Tests: `src/test/components/alert/` (`alert.test.ts`; `alert.browser.test.ts`: the frame, the banner),
  `src/test/react/alert.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page "Alert" in "Feedback"
  (`src/explorer/components/alert/alert.md`, see "Pages written in Markdown").
