# Link

A link in the theme's look, in the size of the text around it: to another page of the app, or to another site.

## Live demo

```html live
<ui-text>
  Members can be invited by every owner of a board. See
  <ui-link href="#link">Roles and rights</ui-link> for what each role may do; the dates follow
  <ui-link href="https://en.wikipedia.org/wiki/ISO_8601" target="_blank" rel="noreferrer">ISO 8601</ui-link>.
</ui-text>
```

## When to use

- A link in a text, a table's cell or a form's description: something with a URL, which the user may open in a new
  tab or copy.

When not:

- An action that changes something ("Show details", "Remove"): a button that reads like a link, see
  [Buttons](#buttons).
- An app's navigation: see [Nav tree](#nav-tree), [Top bar](#top-bar) and [App frame](#app-frame).

## Features

- **A link of its own**, with an `href`. See [In a text](#link/in-a-text).
- **A new tab**, by `target` and `rel`. See [New tab](#link/new-tab).
- **An app's router** navigates: a cancelable event. See [Router](#link/router).
- **A router's own link component** gets the look. See [Own link](#link/own-link).

## Keyboard

| Key   | What it does       |
| ----- | ------------------ |
| Tab   | Moves to the link. |
| Enter | Follows the link.  |

## Good to know

- It has no size of its own: a link in a small text is small.
- It is always underlined: a link must not differ from the text around it by its color alone.
- With an `href`, an `<a>` in the content would be a link in a link: the element warns.
- Without an `href`, `target` and `rel` are those of the app's own `<a>`, and there is no `navigate`.
