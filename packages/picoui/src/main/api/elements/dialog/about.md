# The dialog

- `DialogElement` (`<ui-dialog>`, entry `picoui/dialog`): a modal dialog of the app's own content, for a dialog the
  controller's types do not fit. The dialogs' controller is built on it (see "The dialogs"): one look, one behavior.
- `open` (a boolean attribute, reflected): whether it is shown; the app sets it. `toggle` (a plain `Event`, not
  bubbling) after each opening and closing, by the user or the app, like the popover's; no `close` event, which
  would say the same.
- The user's request to close it (Escape, the close button, a click on the backdrop) fires the cancelable `cancel`
  (the native name). Not canceled, the element sets `open` to `false` (then `toggle`); canceled, it stays open (an
  app's "unsaved changes"). Escape is handled on `keydown`: the browser lets a dialog refuse its close request only
  once per activation.
  - An Escape while a popover of this package is open in the dialog (a date field's calendar, the popover element,
    the event calendar's) closes only that one, the one opened last first (`shared/open-popovers.ts`).
- `closedBy` (`closedby`, `DialogClosedBy`, reflected), as on the native `<dialog>`: `closerequest` (the default:
  Escape and ×), `any` (also a click on the backdrop), `none` (nothing, and no × button). Every request goes
  through `cancel`.
- Its parts: `heading` and `subheading` (attributes, reflected; the slots `heading` and `subheading` replace their
  text, for a heading that is more than text: the controller's titles), the slots `icon`, `actions` (the header's
  end, before ×), the default slot (the body, which scrolls) and `footer` (one row, its content at the end). The
  header and the footer only with content. Labelled by the heading.
- The settings are the controller's, with the same names and types: `surface` (`DialogSurface`), `width`
  (`DialogWidth`), `maximizable`, and `maximized` (reflected; the Maximize button toggles it, the app may set it).
  All reflected; an invalid attribute is the default, an invalid property throws a `RangeError`. A change while open
  takes effect at once. The types are in the element's declaration.
- The body has room on top for a focus ring (`0.3em` of padding, taken back by a negative margin, so the content
  stays in its place): it is the scroll area, which cuts what lies outside it, and a ring is outside its control's
  border.
- The focus: an element with `autofocus` in the content, else the body's first control, else the surface; the
  header's buttons and actions never take the first focus. Closed, the focus goes back to where it was. The page is
  inert behind it (the top layer), and its scroll locked while open.
- Forms (the login's rule): a submit button in the footer without a form of its own submits the body's first
  `<form>` (`requestSubmit()`), after the click's whole dispatch, so the app's listener cancels it.
- The look from the package's theme, the controller's, no keys of its own; its entrance and closing animated (none
  with reduced motion). Parts: `base` (the surface), `header`, `heading`, `subheading`, `body`, `footer`, `close`,
  `maximize`.
  Texts: `dialogLabelClose`, `dialogLabelMaximize`, `dialogLabelRestore`. The header's buttons are this package's
  (`internal-dialog-button-<n>`), each with its name as a tooltip, this package's too
  (`internal-dialog-tooltip-<n>`), never a `title`.
- The controller's element (`internal-dialogs-dialog-<n>`) holds one in its shadow root
  (`internal-dialogs-shell-<n>`) and forwards its parts into the slots (composition, not a subclass): its own
  parts stay its own (the buttons by kind, the form's flow, the question, the spinners). What the two say to each
  other (`components/dialog/dialog-channel.ts`, internal symbols): the owner's entrance (the spinner's drop), its
  first focus, the Maximize button's change; the shell's parts (the surface, the content, the body) for the
  controller's animations.
- Not in it: a light dismiss without a backdrop, a non-modal dialog, a size of its own (`width` only), until a page
  needs them.
- React: `Dialog` (`open` controlled only when given, `onToggle(open)`, `onCancel(event)`; `heading`, `subheading`,
  `surface`, `width`, `maximizable`, `closedBy` as properties; `maximized` set only when the prop changes, so the
  user's choice stays meanwhile; `icon` in a `<span slot>`, `actions` and `footer` by `rowSlot`; `children` the body;
  `ref`); on the server nothing. Vue: `Dialog`, `v-model:open`, `@cancel`, its slots `icon`, `actions`, `footer`.
- Tests: `src/test/components/dialog/dialog.browser.test.ts` (jsdom has no modal dialogs),
  `src/test/react/dialog.test.tsx`, `src/test/vue/elements.test.ts`, and the controller's
  (`src/test/components/dialogs/`). Explorer: the page "Dialogs", its first views "Element" and "Element: unsaved
  changes".
