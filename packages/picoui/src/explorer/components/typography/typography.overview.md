# Typography

A heading and a text in the theme's sizes and colors: the page's own words, in the same look as the elements beside
them.

## Live demo

```html live
<ui-heading level="1">Supervisory Board</ui-heading>
<ui-text size="large">The board meets four times a year.</ui-text>
<ui-heading level="3">Members</ui-heading>
<ui-text>Its members are elected for <b>four years</b>; the chair is chosen among them.</ui-text>
<ui-text size="small" tone="muted">Last changed on Dec 4, 2026.</ui-text>
```

## When to use

- The headings of a page built from these elements: their sizes and weight follow the theme.
- A paragraph, a hint or a caption whose size and color should be the theme's, whatever the page's own CSS.

When not:

- A page's title with its actions: a [page header](#page-header).
- The heading of a form's section: the form section, see [Form layout](#form-layout).
- A page that has its own type scale already: plain `<h2>` and `<p>` are fine.

## Features

- **Headings**: `level` 1 to 6, each with its size. See [Headings](#typography/headings).
- **Heading sizes**: the size of another level, whatever the heading's own. See
  [Heading sizes](#typography/heading-sizes).
- **Texts**: `small`, `medium` and `large`. See [Texts](#typography/texts).
- **Text tones**: a muted text, and the colors of a state. See [Text tones](#typography/text-tones).

## Good to know

- A heading's level is its place in the page's outline, and its size too unless `size` names another level's.
- The muted color and the colors of a state are the theme's: a page's own CSS cannot read them.
- For assistive tech the heading is a heading of that level, though it is no `<h2>`.
- Both have no margin: the gaps are the layout's, see [Layout](#layout).
- The font is the page's, as everywhere.
