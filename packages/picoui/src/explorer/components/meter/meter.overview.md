# Meter

A bar that shows how much of something is used or reached: the hours of a budget, the disk space, a target. With a label and
the value as a text above it, or only the bar.

## Live demo

```html live
<ui-stack>
  <ui-meter label="Website relaunch" value="118" max="160" value-text="118 of 160 h"></ui-meter>
  <ui-meter label="Trade fair" value="37" max="40" value-text="37 of 40 h" tone="warning"></ui-meter>
  <ui-meter label="Support" value="23" max="20" value-text="23 of 20 h, 3 h over" tone="danger"></ui-meter>
  <ui-meter label="Weekly target" value="40" max="40" value-text="40 of 40 h" tone="success"></ui-meter>
</ui-stack>
```

## When to use

- How much of a limit is used: a budget, a quota, the seats of a plan.
- How much of a target is reached.
- The parts of a whole below each other, e.g. the hours per project.

When not:

- The progress of a task that runs: the [progress dialog](#dialogs), or a file's in the [file upload](#file-upload).
- A state without an amount: a [badge](#badge).

## Features

- **Texts**: a label and the value in the app's words. See [Label and value](#meter/label-and-value).
- **Tones**: `info`, `neutral`, `success`, `warning` and `danger`. See [Tones](#meter/tones).
- **Own colors**: a category's color. See [Own colors](#meter/own-colors).
- **Only the bar**: for a table's cell. See [Only the bar](#meter/only-the-bar).

## Good to know

- A value above the maximum fills the bar, nothing more: say it in the text and choose the tone.
- It never changes its color by itself.
- Screen readers read the value's text, or the percentage without one.
