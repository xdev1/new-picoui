# The toasts

Toasts: `new ToastsController(host?)`, in this package's theme, texts and elements.

- Use:
  ```ts
  const toasts = new ToastsController(this); // in an element; anywhere else without `this`

  toasts.success('Saved');
  toasts.info({ message: 'The message was archived.', actions: [{ label: 'Undo', onClick: restore }] });
  ```
- The controller (`ToastsController`): `info`, `success`, `warn`, `error`, `loading` (a text, or `ToastOptions`:
  `message`, `title`, `icon`, `duration`, `actions`, `dismissible`), each gives a handle (`dismiss()`, `set()`: the
  toast replaced, e.g. a loading one by its result); `promise(promise, { loading, success, error })`; `dismissAll()`,
  `configure(config)` (replaces the config, also for the toasts on screen), `destroy()`.
- Its config (`ToastsControllerConfig`, all optional; given by `configure()`, the constructor takes only the host):
  `placement` (six, `bottom-end` by default), `size`, `appearance` (`light`, `dark`, `solid`; one, or per type),
  `stacked`, `maxVisible` with `overflow` (`evict`, `queue`), `autoTitles`, `autoIcons` (on by default). No theme, no adapter, no texts in it.
- The theme and the texts are the provider's the stack is mounted in, like every element here: the stack asks it
  (`UiConfigLink`, connected with the first toast), and follows its changes in place.
  - Mounted in the provider the host is in, else in the page's provider, else in `document.body` (the dialogs'
    rule); read once, with the first toast. Each controller has a stack of its own.
  - The host's disconnect does nothing: a toast outlives the view it is about ("Saved" after a page closed).
  - Internal: a framework's `AppRoot` mounts the page's one stack in a place of its own (`createToastStack(config,
    mountTarget)`, no entry exports it).
  - A toast may name its provider (internal, `toastProvider`: a framework's `AppRoot`, whose toasts share one
    stack): it has that provider's theme and texts. The stack keeps a look per provider (`data-look` on the toast,
    its shadow stylesheet and its action buttons' `<style>`, the provider asked by that `<style>`), dropped with its
    last toast.
  - The look from the package's theme (`toastThemeOf`, one per theme): the card in the fields' colors with
    `popupBorderRadius`, the message muted, the error in `dangerColor`. Its own, as the theme has no keys for them:
    the colors of info, success and warning (the design language's status colors), the shadow (tighter than the
    popups': the cards lie close), the dark and the solid card.
  - The texts: the keys `toast…` of the namespace `ui` (`toastDismiss`, and the types' words `toastInfo`, …:
    the automatic titles and the names for screen readers).
- A toast's actions are this package's button as a link (`internal-toasts-button-<n>`), in the type's color; the
  toast itself `internal-toasts-toast-<n>`. Content (`ToastContent`: a string or a node) in the toast's light DOM.
- The behavior: the countdown ring (paused while hovered, focused, or the tab hidden), Escape
  (not one a dialog handled), swipe to dismiss (touch and pen), two live regions that announce the toasts, the
  stacked pile.
- Files of `src/main/components/toasts/`: `controller.ts`, `element.ts` (the toast element and its stylesheet),
  `styles.ts` (the stack's), `renderer.ts` (the views into the stack), `spec.ts` (a toast's view, internal),
  `toast-theme.ts`, `placement.ts`, `view.ts`, `icons.ts`, `icon-shapes.ts`, `texts.ts`, `css.ts`. The API types:
  `src/main/api/toasts/toast.ts`.
- Tests: `src/test/components/toasts/toasts.browser.test.ts` (the Web Animations API and real focus). Explorer: the page
  "Toasts" (`src/explorer/components/toasts/toasts.md`, see "Pages written in Markdown").
