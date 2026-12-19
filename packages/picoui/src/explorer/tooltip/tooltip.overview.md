# Tooltip

A short text about a control, shown while the pointer rests on it or the keyboard's focus is on it: the name of an
icon-only button, a shortcut, a word of explanation.

## Live demo

```html live
<div class="app-buttons">
  <ui-tooltip text="New board">
    <ui-button type="button">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </ui-button>
  </ui-tooltip>
  <ui-tooltip text="Sends the board to every member for approval.">
    <ui-button type="button" variant="primary">Submit</ui-button>
  </ui-tooltip>
</div>
```

## When to use

- The name of a button that shows only an icon.
- A hint that helps but is not needed: a shortcut, what an action does.

When not:

- What the user must read: a touch screen has no tooltips. A field's `description`, see [Inputs](#inputs), or a text
  in the page.
- Something to click or to select (a link, a button): a tooltip is text only. A dialog, see [Dialogs](#dialogs).
- A message about what happened: a toast, see [Toasts](#toasts).

## Features

- **The name of an icon-only button**: no `aria-label` of its own. See [Icon button](#tooltip/icon-button).
- **A description** of a control that has a name. See [Description](#tooltip/description).
- **Several lines**: a long text wraps, a line break starts a new one. See [Several lines](#tooltip/several-lines).
- **Any element** as its trigger. See [Any element](#tooltip/any-element).

## Keyboard

| Key    | What it does                                    |
| ------ | ----------------------------------------------- |
| Tab    | The focus on the trigger shows the tooltip.     |
| Escape | Hides the tooltip; the focus stays where it is. |

## Good to know

- It adds no box: the trigger keeps its place in its row or grid.
- It shows above its trigger, below where there is no room, and never leaves the window.
- The pointer may move onto the tooltip: it stays, so its text can be read with a magnifier.
- A click's focus shows nothing: only the pointer's rest or the keyboard's focus does.
