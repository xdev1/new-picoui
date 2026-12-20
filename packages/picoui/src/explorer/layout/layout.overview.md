# Layout

Six elements that place their children: a stack, a cluster, a flank, a grid, columns and a center. None has a
breakpoint of the screen: each follows its own width, so a layout works in a page, a dialog and a narrow panel alike.

## Live demo

```html live
<ui-stack>
  <ui-flank side="end" flank-width="12em">
    <div class="app-box">Content</div>
    <div class="app-box">Flank</div>
  </ui-flank>
  <ui-grid min-column-width="10em">
    <div class="app-box">One</div>
    <div class="app-box">Two</div>
    <div class="app-box">Three</div>
    <div class="app-box">Four</div>
  </ui-grid>
  <ui-cluster justify="end">
    <ui-button>Cancel</ui-button>
    <ui-button variant="primary">Save</ui-button>
  </ui-cluster>
</ui-stack>
```

## When to use

- **Stack**: things one below the other, with the same gap.
- **Cluster**: things side by side that wrap: buttons, badges, a toolbar.
- **Flank**: two things, one as wide as it needs and the other with the rest, stacked when it gets narrow.
- **Grid**: cards of equal width, as many columns as fit.
- **Columns**: a page's areas on a fixed number of columns (12), each spanning some, other spans in a wider place.
- **Center**: a column of text or a form in the middle of a wide page.

When not:

- The fields of a form with their labels: the [form layout](#form-layout).
- The frame of an app: the [cockpit](#cockpit) or the [app frame](#app-frame).
- A layout with named areas: plain CSS grid.

## Features

- **One scale of gaps**: `none`, `extra-small`, `small`, `medium` and `large`, in the size of the text around.
- **Stack** and its alignment: see [Stack](#layout/stack).
- **Cluster**, aligned and justified: see [Cluster](#layout/cluster).
- **Flank**, at the start or the end: see [Flank](#layout/flank).
- **Grid**, with a least column width: see [Grid](#layout/grid).
- **Columns**, with spans for a medium and a large width: see [Columns](#layout/columns).
- **Center**, with a most width and a gutter: see [Center](#layout/center).

## Good to know

- A gap is a step of the scale, never a free value; a width (`minColumnWidth`, `maxWidth`) is any CSS length.
- They set no font size: their content's text stays as it is.
- They nest: a stack of clusters, a flank in a grid's card.
- The columns' steps are their own width's (36em and 60em), not the screen's: the same columns in a narrow panel
  stay narrow.
