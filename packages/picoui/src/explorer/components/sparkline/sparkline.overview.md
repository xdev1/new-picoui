# Sparkline

A small line chart without axes, texts or a scale: how a number went, right beside that number. It shows a shape, not
values to read.

## Live demo

```html live
<ui-stack>
  <ui-text>Revenue <b>€48,200</b> <ui-sparkline values="31 34 33 38 41 40 45 48" appearance="gradient" curve="smooth" tone="success" label="Revenue, rising for eight months"></ui-sparkline></ui-text>
  <ui-text>Open tickets <b>4</b> <ui-sparkline values="12 11 11 9 8 8 5 4" label="Open tickets, falling"></ui-sparkline></ui-text>
  <ui-text>Errors <b>12</b> <ui-sparkline values="1 1 2 1 4 6 9 12" appearance="filled" tone="danger" label="Errors, rising fast"></ui-sparkline></ui-text>
</ui-stack>
```

## When to use

- Beside a number, to say where it comes from: rising, falling, level, jumping.
- In a table's cell, a line per row to compare.
- In a tile of a dashboard, below its number.

When not:

- Values to read, axes, several series: a chart (the add-on "Charts").
- A share of a whole or of a limit: a [meter](#meter).
- A state without a history: a [badge](#badge).

## Features

- **Values**: as an attribute or a property. See [Values](#sparkline/values).
- **Appearance**: a line, filled, or with a gradient. See [Appearance](#sparkline/appearance).
- **Curve**: straight, smooth or in steps. See [Curve](#sparkline/curve).
- **Tones**: `info`, `neutral`, `success`, `warning` and `danger`. See [Tones](#sparkline/tones).
- **Any size**: by the app's CSS. See [Size](#sparkline/size).

## Good to know

- The scale is the values' own, not from zero: a small change fills the height. Lines side by side are not on one scale.
- It never colors itself by its direction: the app says what a rise means.
- Without a `label` screen readers skip it: the number beside it must say enough.
