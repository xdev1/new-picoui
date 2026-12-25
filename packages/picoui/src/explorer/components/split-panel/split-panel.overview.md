# Split panel

Two panes with a divider between them, which the user drags to give one of them more room: a tree beside a table, a
list beside its content.

## Live demo

```html live
<ui-split-panel class="app-split-panel" position="14em" min="8em" max="70%">
  <ui-stack slot="start" gap="small" class="app-pane">
    <ui-heading level="3">Folders</ui-heading>
    <ui-text>Drag the line, or focus it and use the arrow keys.</ui-text>
  </ui-stack>
  <ui-stack slot="end" gap="small" class="app-pane">
    <ui-heading level="3">Files</ui-heading>
    <ui-text>This pane has the rest of the width. A double click on the line puts it back.</ui-text>
  </ui-stack>
</ui-split-panel>
```

## When to use

- Two parts of a page that the user wants in different sizes: a navigation tree and its content, an editor and
  its preview.
- A part whose content may be wider than its place: long names in a tree.

When not:

- A list of entries with the content of the chosen one, with its narrow form and its way back: see
  [List with detail](#list-detail).
- Two parts in fixed sizes: a flank, see [Layout](#layout).

## Features

- **Sizes in any unit**, kept in that unit when dragged. See [Two panes](#split-panel/two-panes).
- **Limits** of the sized pane. See [Limits](#split-panel/limits).
- **Either pane** keeps its size when the window changes. See [The end pane](#split-panel/the-end-pane).
- **One above the other**. See [Vertical](#split-panel/vertical).
- **The position to keep**, told while and after a move. See [The position](#split-panel/the-position).
- **One pane at a time** in a narrow place. See [A narrow place](#split-panel/a-narrow-place).

## Keyboard

| Key        | What it does                                      |
| ---------- | ------------------------------------------------- |
| Tab        | To the divider.                                   |
| Arrow keys | Move the divider a step; with Shift a larger one. |
| Home, End  | Move the divider to its limits.                   |

## Good to know

- It is as high as the app says: give it a height, or put it where it is stretched. Each pane scrolls on its own.
- It stores nothing: an app that remembers the position keeps it itself.
- On a touch screen the divider is grabbed in a wider area around it.
