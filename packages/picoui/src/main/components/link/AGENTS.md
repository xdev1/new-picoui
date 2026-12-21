# The link

- `LinkElement` (`<ui-link>`): a link in the theme's look. Inline, and no font size of its own (an exception to "every
  host has `largeFontSize`", like the layout elements): it has the size of the text around it.
- One element, two forms; `href` decides who owns the `<a>`:
  - With an `href` (an attribute, reflected): the element's own `<a>` in its shadow root (the part `link`,
    `delegatesFocus`), with `target` and `rel` (attributes, reflected, `''`: none), its content the link's text.
  - Without one: only the look, for the `<a>` in its content (`::slotted(a)`): an app's own link, e.g. a router's link
    component (typed routes, preloading), which no event of ours replaces. `target` and `rel` do nothing then, and
    there is no `navigate`.
  - Both at once would be a link in a link: with an `href` and an `<a>` as a child, the element warns
    (`console.warn`), once.
- A plain click on its own link (the main button, no modifier key, no `target` but `_self`, not canceled already)
  fires the cancelable `navigate` (`LinkNavigateDetail`: `href`, as given, not resolved; bubbling, composed): a router
  cancels it and navigates itself, else the browser follows the link, as for every other click (a new tab, the
  keyboard's Enter is a click too). A real `<a href>`, unlike the navigation elements' buttons (see "The nav tree"):
  a link in a text is to be opened in a new tab and copied.
- The look: the accent, always underlined (a link in a text must not differ from it by its color alone; `1px`, `2px`
  under the pointer), pressed a darker accent, the focus ring in the accent `2px` out. No color for a visited link. No
  theme keys of its own, no texts.
- Not in it: `variant`, `size`, `disabled` (HTML has no disabled link: a link that leads nowhere is text), `download`,
  a mark for another site's link, until a page needs them. An action that reads like a link is the button's
  `variant="link"`.
- React: `Link` (`href`, `target`, `rel`, `children`, `ref`; `onNavigate(href)`: the app's router, with it the
  element's `navigate` is canceled); on the server only its children. Vue: `Link`, `@navigate`. In an app with a
  router whose component is named `Link` too, one of the two is imported under another name.
- Tests: `src/test/components/link/` (`link.test.ts`; `link.browser.test.ts`: the look of both forms, the focus),
  `src/test/react/link.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page "Link" in "Navigation"
  (`src/explorer/components/link/link.md`, see "Pages written in Markdown").
