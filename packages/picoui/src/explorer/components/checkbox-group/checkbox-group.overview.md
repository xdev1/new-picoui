# Checkbox group

A checkbox per option, under one label: several values out of a short list, all of them in sight.

## Live demo

```html live
<ui-checkbox-group label="Toppings" description="As many as you like"></ui-checkbox-group>
```

```ts live
import 'picoui/checkbox-group';

const group = document.querySelector('ui-checkbox-group')!;

group.options = [
  { value: 'cheese', label: 'Cheese' },
  { value: 'olives', label: 'Olives' },
  {
    value: 'truffle',
    label: 'Truffle',
    description: 'Sold out',
    disabled: true,
  },
];

group.values = ['cheese'];
```

## When to use

- A few options of which any number may be chosen: the days of a week, the channels of a notification.
- The options are worth reading before choosing: each may have a description.

When not:

- Many options, or little room: a select field with `multiple`, see [Choices](#choices).
- Exactly one of the options: a [radio group](#radio-group).
- One single yes or no: a [checkbox](#checkbox).

## Features

- **Options as data**: `options`, each with a label, a description and `disabled`. See
  [Options](#checkbox-group/options).
- **In a row**: `orientation="horizontal"`, a row that wraps. See [In a row](#checkbox-group/in-a-row).
- **In a form**: one entry per chosen value under its `name`; `required` asks for at least one. See
  [In a form](#checkbox-group/in-a-form).

## Keyboard

| Key   | What it does                  |
| ----- | ----------------------------- |
| Tab   | To the next box               |
| Space | Checks the box or unchecks it |

## Good to know

- `values` are in the options' order, whatever the order of the clicks.
- The options are only data: there is no element per option.
- The message shows after the focus left the whole group, not after each box.
