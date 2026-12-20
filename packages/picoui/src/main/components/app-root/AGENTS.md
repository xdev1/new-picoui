# The provider

- The only way to give the fields an adapter and a theme: no class config, no page-wide default. Without a provider,
  English texts and the default theme.
- An element has the provider it is in, and an element in none has none (English, the default theme), whatever
  other providers the page has: no page-wide fallback.
  - "In": by the document, for an element the app wrote as markup or made by script.
  - For the element of a React or Vue component: by the framework's tree, the nearest `AppRoot` around the
    component, also where the document has the element elsewhere (a portal, a `<Teleport>`: another library's
    dialog appended to `body`). Without an `AppRoot` in that tree, by the document.
  - How (`shared/ui-context.ts`, internal): an `AppRoot` gives the components inside a handle of its provider
    element (React's context, Vue's `provide`), and each component assigns its element to it (`assignProvider`):
    the element hands every request that reaches it (its own, and those from inside it: its shadow root, its
    content) on to that provider's element. A request answered by another provider, or by none, before the
    assignment is asked again.
  - The page's provider (the first in the document that is in no other and is shown) is only the default place
    of the dialogs and the toasts of the elements' controllers, which then are in it. A framework's dialogs and
    toasts are its `AppRoot`'s (see the package's "React").
- `AppRootElement` (registered by the app; `display: contents`, its content in a slot): `i18n: I18nAdapter |
  null` and `theme: UiTheme | null`, properties only. `null` (the default): the outer provider's, else none. The theme is compared by its values (a new object with the
  same values changes nothing), the adapter by its identity (a language switch is its `onChange`).
- Every field and the button ask the nearest provider when connected (the Web Components Community Group's context
  protocol: a `context-request` event, bubbling and composed, so it crosses shadow roots; the key internal), and
  follow its changes; on disconnect they end it, so a moved field takes the provider it lands in. No public
  `i18n` or `theme` on the fields: only the provider sets them.
- A provider defined or connected after its fields announces itself (`context-provider`): the fields without one ask
  again. A provider is itself a consumer of the outer one.
- A change applies in place (no new element): the stylesheet, the texts; the choice fields' popup made anew, the date
  field's picker made anew (it takes its theme and adapter only when made) with its value and properties.
