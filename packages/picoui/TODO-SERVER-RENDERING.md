# **TODO: server rendering for every element**

**Open work. Two of about fifty elements render on a server: the card and the breadcrumb.** Every other React
component renders nothing there, or only its children. This file says what is left, how each part is done, and why.
What is built and decided: `AGENTS.md`, "Server rendering".

## Why this must be done

- **The page is empty until the script ran.** A server-rendered React app (Next.js, React Router, TanStack Start)
  sends HTML first. A component that renders nothing there leaves a hole: no button, no field, no table. The user
  sees the app's texts without its controls, then everything appears at once.
- **The layout jumps.** A component that renders only its children (`Stack`, `Grid`, `FormLayout`, `Cockpit`) sends
  them without their layout. With the script the children move to their places: a visible jump, and a bad
  Cumulative Layout Shift (the Core Web Vitals' measure of it), which search engines rate.
- **Nothing for who reads only the HTML.** Search engines, link previews, and a browser whose script is slow or
  fails get a page without its navigation and its content in our elements.
- **It is the one place where the React components do not feel like React's.** An app's own components and every
  React UI library render on a server. Ours are the exception, and the app's developer has to know it.
- **Half done is worse to explain than done.** Today the answer to "does picoui work with server rendering?" is
  "the card and the breadcrumb". That is a proof of the way, not a feature.

## How an element gets its server rendering (the recipe)

The card and the breadcrumb are the models (`card-element.tsx`, `breadcrumb-element.tsx`, `react/card.tsx`,
`react/breadcrumb.tsx`).

1. **One function for the element's tree.** Move the JSX of the element's render into a function of the module that
   takes only values (the props, the theme, the adapter, which slots have content, optional handlers) and no
   element: `cardView(heading, filled, onSlotChange?)`.
   - Why: a server has no element. The same function for both gives the same tree, so the browser takes the
     server's nodes over and patches nothing.
2. **`view` in the element's config**, which calls that function with the props and the `ViewContext`:
   ```ts
   view: ({ heading }, { slots }) => cardView(heading, { actions: slots.has('actions'), footer: slots.has('footer') }),
   ```
3. **The element's render calls the same function**, with its handlers.
4. **What the element reads from the DOM at run time needs a value on a server**: which slots have content (from
   the component's children, `ViewContext.slots`), a width (see "Layout that script measures"), its item elements.
5. **The React component names the class**: `type: CardElement` in `useUiElement`'s options, in place of `server`.
   A prop the element gets in another form: `viewProps` (the breadcrumb's `items`).
6. **Tests**, per element:
   - `src/test/react/ssr.server.test.tsx` (plain Node): the markup, and a file snapshot `ssr/<element>.html` from
     a fixture in `ssr/fixtures.tsx`.
   - `src/test/react/ssr.browser.test.tsx` (Chromium): that file parsed, shown before any script, hydrated without
     a mismatch and without `console.error`, the same nodes after it, its handlers working.
7. **The notes**: the element's `about.md` ("on the server nothing" goes), and the list in `AGENTS.md`, "Server
   rendering".

## What is left, in the proposed order

### 1. The elements rendered with the virtual DOM (the recipe as it is)

Their render is JSX already; each is a step like the breadcrumb's.

- [ ] `badge`, `link`, `button`, `page-header`, `alert`, `description-list` (with its item element).
- [ ] `app-frame`, `nav-tree`, `top-bar`, `cockpit`, `quick-search` (closed: an empty root).
- Why first: the least work per element, and with the cockpit, the top bar and the app frame the frame of a page
  is there before the script, which is what a user sees first.
- To solve on the way:
  - **Nested elements.** The cockpit's tree has this package's top bar, nav tree, buttons and menus inside
    (`internal-cockpit-top-bar-<n>`). `renderToString` of the virtual DOM writes their tags, not their shadow
    roots. A server's markup needs each inner element's own template too: `serverMarkupOf` has to go down into
    the elements of the tree whose class has a `view`.
  - **Icons.** An icon is an empty place in the server's markup (`internal-place-<n>`), drawn with the script. A
    CSS image can be drawn on a server (a mask in the place's own template); a framework's icon is the
    framework's to render into the place's container.
  - **The internals' roles.** `role="group"` of the card and the alert's `status` are set on the element's
    internals, which a server does not have. Without the script, assistive tech does not get them. Possible: the
    role as an attribute in the server's markup, taken away when the element is defined.

### 2. The elements without a view of their own (a static shadow root)

- [ ] The layout elements (`stack`, `cluster`, `flank`, `grid`, `center`), `heading`, `text`, `form-layout`,
      `form-section`, `form-actions`, `tabs` (with `tab`, `tab-panel`), `tooltip`, `popover`, `context-menu`, `status-view`, `login`,
      `tree-view`.
- What to do: their shadow root is built by hand (`shared/elements.ts`: `elementOf()`, `slotOf()`). Each gets a
  `view` of that small tree (mostly a `<slot>` and the styles), and its render goes through the virtual DOM.
- Why: these are the ones whose children jump today. A `Grid` without its stylesheet is a column; with the
  template it is a grid before any script.
- To solve on the way:
  - **Widths as a `<style>`** (`LengthStyle` of the layout elements): part of the view, so of the template.
  - **Elements without a shadow root** (`tab`, `tab-panel`): styled by their owner through `::slotted`, so only
    their attributes are to write (`role`, `hidden` on the panels that do not show).
  - **Layout that script measures** (the form layout below `17.5em`, the app frame's `compact`, the cockpit's
    narrow layout, the top bar's "More"): a server does not know the width. It renders the wide form; the
    element corrects it when defined. Where CSS alone can decide (a container query), move the rule there, so no
    correction shows.

### 3. The fields (rendered imperatively)

- [ ] The four text fields, `number-field`, `checkbox`, `switch`, the two groups, the three choice fields,
      `date-field`, `file-upload`, `menu-button`.
- What to do: their controllers build and change the shadow DOM by hand, in `hostUpdate` (`TextFieldController`,
  `ChoiceFieldController`, `CheckboxController`, `OptionGroupController`, `FieldParts`). Each needs its tree as a
  function of values, like every view. Two ways:
  1. The controllers' rendering rewritten on the virtual DOM (one way of rendering in the whole package; the
     larger change, and what is typed, the caret and the focus must survive every render).
  2. A view only for the first tree, and the controller takes its elements over by their parts in place of
     creating them (smaller; two descriptions of one tree, which a test has to keep the same).
  - Proposed: 1, with the text field first, as the proof.
- Why: a form is the most common page of a business app, and it is empty on a server today.
- To solve on the way:
  - **What the user typed before the script.** A server's `<input>` is usable at once. The takeover must read its
    value and treat it as the user's (`input`, the form value), not put the property's start value over it.
  - **Form participation without script.** The inner input is in a shadow root, so a form submitted before the
    script does not have the field's value. Either accepted and written down, or a hidden input in the light DOM
    until the element is defined.
  - **The validity and the message**: only with the script; a server renders the app's `error` alone.
  - **The popups** (a select's list, the date field's picker, a menu): closed on a server, so nothing to render.
    The date picker core has its own `renderToString()`, for `<DatePicker>`, which is always shown.

### 4. The data table, the dialogs and the toasts

- [ ] `data-table`: not on the component library, its own model and view. A server can render the frame, the
      header row and "Loading…" (the columns are known); rows only if the app gives the first page with the
      controller (a new option, to be discussed). The app's cell content is React's, in slots, which React renders on
      a server as the element's children.
- [ ] Dialogs and toasts: opened by script, so nothing on a server. Nothing to do; written here so nobody looks.
- [ ] `<ui-date-picker>`: the core's `renderToString()` as the element's server markup.

### 5. Around the elements

- [ ] **One stylesheet per page.** Every server-rendered element has its whole CSS in its template: a page of 200
      badges has it 200 times. Declarative adopted stylesheets (`<template shadowrootadoptedstylesheets>`, a proposal
      of the Web Components Community Group, in no browser yet) are the way; until then the first element of a kind
      could have the `<style>` and the later ones a `<link>` to a stylesheet the app serves. To be decided.
- [ ] **The tag.** A server writes `internal-<name>-1`, the tag the browser gives first. With a second copy of
      the library on the page that tag is taken, the browser's component registers `-2`, and React renders the
      element anew (the server's is thrown away). The components need one tag that does not depend on the order.
- [ ] **The theme and the texts from React's tree in the browser.** On a server they come from React's context of
      the `AppRoot`s; in the browser the element asks the provider element. For a component in a portal the two can
      differ (the page's provider, not the nearest `AppRoot`), which would be a mismatch after hydration. The
      components should hand the context's values to their element (an internal channel, no public property).
- [ ] **Vue.** `picoui/vue` has no server rendering at all. Vue's `renderToString` needs the same: the element's
      tag with its template (`createComponent`), the hold (`defer-hydration`), and Vue's rule for a mismatch of a
      custom element's attributes.
- [ ] **The custom elements without a framework.** A server that writes `<ui-card>` itself (a template engine, a
      static site generator) has no function for the template yet: `serverMarkupOf` is internal. A public
      `renderElementToString(tag, props)` or similar, to be discussed.
- [ ] **Streaming and React Server Components**: not tested. The components are client components (they use
      hooks); a test app with Next.js' App Router and one with streaming (`renderToPipeableStream`, a `Suspense`
      boundary around our components) has to show that the template and the hold work there.
- [ ] **The docs**: a page `docs/server-rendering.mdx` (what renders, the `AppRoot` on a server, what the browser
      must have: Declarative Shadow DOM, in every current browser), and the explorer's home.

## **TODO: React Server Components**

Server Components run only on a server and may use no hooks; everything with hooks must be in a file marked
`'use client'` (a Client Component). Nothing here is tested with them yet.

- [ ] **`'use client'` in the built React entry.** The components use hooks, so they are Client Components. To
      check first: whether `dist/react.js` has the directive (the build probably drops it). Without it,
      `import { Button } from 'picoui/react'` in a Server Component ends with an error in Next.js, and the app has to
      wrap every component in a `'use client'` file of its own.
  - What to do: the directive as the first line of the built entry and of every chunk it imports (the build,
    `vite.config.ts`), and a test that reads it in `dist/react.js`.
  - Why: an app with Next.js' App Router writes Server Components by default. A library whose components cannot
    be imported there looks broken, though the fix is one line.
- [ ] **A test app with Server Components** (Next.js' App Router): a Server Component that renders our components
      with plain props and React content (`children`, `actions`, `footer`), an `AppRoot` in a client file, a streamed
      `Suspense` boundary around a card. To show: the import works, the server's template arrives in a streamed
      part, the hold (`defer-hydration`) and the takeover work there.
  - Why: what is said about them here is derived from the code and from React's rules, not measured.
- [ ] **The docs** (`docs/server-rendering.mdx`): what an app has to know.
  - Functions do not pass from a Server to a Client Component: `onChange`, `load`, `upload`, a menu item's
    `onSelect`, a column's `render`, the `AppRoot`'s `i18n` adapter. These places belong in a client file of the
    app's, as with every React library.
  - The hooks (`useDialogs`, `useToasts`, `useFormValidation`, `useDataTableController`) only in client files.
  - Texts, numbers, lists without functions and React content pass.
- Server Components do not replace the server rendering above: a Client Component is still rendered to HTML on
  the server, so a component that renders nothing there leaves the same hole.

## Done when

- Every React component of an element renders its element on a server; none has the option `server` left
  (`useUiElement`), and the option is removed.
- A test goes through every component of the React entry and fails for one without server markup.
- The home's statistics or a test page shows a page of the explorer rendered on a server, without script, looking
  like the one with it.
