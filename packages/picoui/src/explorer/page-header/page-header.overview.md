# Page header

The header of a page: its title with its badges, its subtitle below, and its actions at the end of the line.

## Live demo

```html live
<ui-page-header heading="Supervisory Board" subheading="Acme Inc. · 9 members">
  <ui-badge slot="badges" tone="success">Active</ui-badge>
  <ui-button slot="actions" size="small">Edit</ui-button>
  <ui-button slot="actions" size="small" variant="danger">Delete</ui-button>
</ui-page-header>
```

## When to use

- The top of a page of a list or of a record: what it is, its status, what can be done with it.
- The same header on every page of an app, so the title and the actions are always in the same place.

When not:

- The header of the whole app, with its modules and a breadcrumb: the [app frame](#app-frame).
- The heading of a section inside a page: a heading, see [Typography](#typography).

## Features

- **Title and subtitle**: texts. See [Title](#page-header/title) and [Subtitle](#page-header/subtitle).
- **Badges** after the title, e.g. a record's status. See [Badges](#page-header/badges).
- **Actions** at the end of the line: buttons, a menu button. See [Actions](#page-header/actions).
- **Narrow**: the actions wrap below the title. See [Narrow](#page-header/narrow).

## Good to know

- Each part shows only when it is given.
- The title is an `h2`: the app's own title is the `h1`.
- One primary action at most; the rest secondary, or in a menu button.
