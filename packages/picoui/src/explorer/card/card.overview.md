# Card

A surface with a frame for content that belongs together, with a heading, actions and a footer where needed.

## Live demo

```html live
<ui-card heading="Next meetings" style="max-width: 24rem">
  <ui-badge slot="actions">2</ui-badge>
  <ui-stack gap="small">
    <ui-text>December 14: Supervisory Board</ui-text>
    <ui-text>December 18: Audit Committee</ui-text>
  </ui-stack>
  <ui-link slot="footer" href="#card">All meetings</ui-link>
</ui-card>
```

## When to use

- A part of a page that stands for itself: a summary on a dashboard, a list of what comes next, a record's details.
- Several such parts beside each other, in a grid.

When not:

- A section of a form: see [Form layout](#form-layout).
- A whole page's title and actions: see [Page header](#page-header).
- Something that asks for an answer: see [Dialogs](#dialogs).
- A card in a card: one frame is enough.

## Features

- **Any content**, in a surface with a frame. See [Content](#card/content).
- **A heading and actions** in a header. See [Heading and actions](#card/heading-and-actions).
- **A footer** below a line. See [Footer](#card/footer).
- **As high as its neighbors** in a grid. See [In a grid](#card/in-a-grid).

## Good to know

- It is a block as wide as its container: a grid or a `max-width` gives it its width.
- With a heading it is a group for assistive tech, named by the heading.
- The whole card is not a button: what can be clicked is in it.
