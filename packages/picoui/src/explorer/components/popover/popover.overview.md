# Popover

A surface with content of the app's at a button, opened by a click: a few fields, a text with a link, a small form.

## Live demo

```html live
<ui-popover label="Share">
  <ui-button type="button">Share</ui-button>
  <ui-stack slot="content" gap="small" class="app-popover">
    <ui-text>Everyone with the link can read the board.</ui-text>
    <ui-text-field label="Link" value="https://example.org/boards/b1" readonly></ui-text-field>
  </ui-stack>
</ui-popover>
```

## When to use

- A few settings or filters of what is shown, at the button that names them.
- More about something than a tooltip may hold: a text with a link, a person's details.

When not:

- A text about a control: a tooltip, see [Tooltip](#tooltip).
- A list of actions: a menu, see [Menus](#menus).
- What the user must answer before going on, or a larger form: a dialog, see [Dialogs](#dialogs).

## Features

- **Any content**: text, links, this package's fields. See [Content](#popover/content).
- **Closed by the app**, from its content. See [Closing from inside](#popover/closing-from-inside).
- **Never outside the window**: it opens where there is room. See [At the window's edge](#popover/at-the-window-s-edge).

## Keyboard

| Key            | What it does                                                 |
| -------------- | ------------------------------------------------------------ |
| Enter or Space | On the trigger: opens the popover, and closes it.            |
| Tab            | From the trigger into the popover's content, and on from it. |
| Escape         | Closes the popover; the focus goes back to the trigger.      |

## Good to know

- It adds no box: the trigger keeps its place in its row or grid.
- One at a time: opening another popover closes the open one.
- The trigger's button says for assistive tech that it opens a dialog, and whether that one is open.
