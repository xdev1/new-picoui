# The breadcrumb

- `BreadcrumbElement` (`<ui-breadcrumb>`): the way to the current page, one line: the pages above it, each a step
  back, then the current one. A `<nav>` (the part `breadcrumb`) with a list (`list`) of its entries (`item`, each
  with the separator before it, a chevron), an entry a button or text (`crumb`). Rendered with `shared/vdom/` (JSX).
- Its entries, two ways (like the select field's options):
  - `items` (a property: `BreadcrumbItem`, `label`, `href?`, `icon?`: before the label, in its color, see "Icons
    and content").
  - Its item elements while `items` is empty: `BreadcrumbItemElement` (`<ui-breadcrumb-item>`; its direct children):
    the text is the label, `href` an attribute (reflected). Never shown themselves (`hidden`); text only, no icon.
    - The breadcrumb knows no tag: an item element is a child with the internal `[readItem]`, and tells its parent
      when it comes, goes or changes (`[syncItems]`; `breadcrumb/item-channel.ts`, no entry exports the symbols).
    - No free markup as entries (links, anything): the breadcrumb must know its entries, for the last one and the
      short form.
- The last entry is the current page: text with `aria-current="page"`, also with an `href`. An entry without an
  `href` is text.
- The slot `item-<index>` replaces an entry's label (a framework's content: a name that is loaded).
- It never changes the URL itself: a click on an entry fires the cancelable `navigate`
  (`BreadcrumbNavigateDetail`: `href`; bubbling, composed), a router cancels it and navigates itself, else the page
  is opened by script (`location.assign()`). The entries are buttons, not links (see "The nav tree").
- One line that never wraps: an entry that does not fit is cut with an ellipsis. Not selectable.
- `compact` (a boolean attribute, reflected): the short form, for a narrow place: only the entry before the
  current one as a step back (a chevron back before it, at most 40% of the line) and the current page, in the
  theme's `fontSize` (else `smallFontSize`). Set by the app (or the app frame); the breadcrumb does not switch by
  its own width.
- `label` (an attribute, reflected): the navigation's name for assistive tech; `''`: the text `breadcrumbLabel`
  ("Breadcrumb").
- The look from the package's theme, no keys of its own: muted, the current page in the text color and bold, an
  entry under the pointer on `hoverBackgroundColor`, the buttons' radius.
- The app frame's breadcrumb is this element (`internal-app-frame-breadcrumb-<n>`): "Home" (with a house before
  it, the cockpit's, `shared/home-icon.ts`) and the frame's `crumbs` as its `items`, the frame's slots
  `crumb-<index>` passed on to its `item-<index + 1>`, `compact` in a phone's header. Its `navigate` is the frame's (the same name and detail, retargeted to the frame).
- Not in it: entries collapsed into a menu ("…"), an entry of only an icon, until a page needs them.
- React: `Breadcrumb` (`items`: the React entry's `BreadcrumbItem`, its `label` a `ReactNode`: a text is the
  element's, anything else in the entry's slot; `label`, `compact`, `onNavigate(href)`, `ref`); a server
  renders the breadcrumb itself, its entries as markup (the package's "Server rendering"; its view is
  `breadcrumbView`). Vue: `Breadcrumb` (`items` with a `VueContent` label, `@navigate`).
  - `BreadcrumbItem` (React and Vue: `href`, its content the label, text only): the item element as a component,
    the breadcrumb's children in place of `items`; the app chooses. A server's markup has the entries of React's
    item components (read from the breadcrumb's children: no element reads them there) and the items themselves,
    hidden, as the browser's render has them.
- Tests: `src/test/components/breadcrumb/` (`breadcrumb.test.ts`; `breadcrumb.browser.test.ts`: one line, the short
  form), `src/test/react/breadcrumb.test.tsx`, `ssr.server.test.tsx` and `ssr.browser.test.tsx` (a server's
  markup), `src/test/vue/elements.test.ts`. Explorer: the page "Breadcrumb" in "Navigation"
  (`src/explorer/components/breadcrumb/breadcrumb.md`, see "Pages written in Markdown").
