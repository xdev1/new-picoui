# The provider

- The only way to give the fields an adapter and a theme: no class config, no page-wide default. Without a provider,
  English texts and the default theme.
- An element outside every provider asks the page's provider (the first in the document that is in no other and is
  shown; the dialogs' and toasts' default place): content in a portal of the app's framework (appended to `body`)
  has the app's look and language. So an app with one provider is one look, wherever its elements are; with nested
  providers, such an element has the page's, not the nearest one's in the framework's tree. A provider outside
  every other is a root: it takes nothing from the page's.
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
