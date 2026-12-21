# Radio group

A radio button per option, under one label: one value out of a short list, all of it in sight.

## Live demo

```html live
<ui-radio-group label="Delivery"></ui-radio-group>
```

```ts live
import 'picoui/radio-group';

const group = document.querySelector('ui-radio-group')!;

group.options = [
  {
    value: 'standard',
    label: 'Standard',
    description: '3 to 5 days, free',
  },
  {
    value: 'express',
    label: 'Express',
    description: 'Next day, 9.90',
  },
  {
    value: 'drone',
    label: 'Drone',
    description: 'Not in your region',
    disabled: true,
  },
];

group.value = 'standard';
```

## When to use

- Two to about six options of which exactly one counts: a plan, a priority.
- The options should be compared before choosing: each may have a description.
- Segmented: a compact switch between a few views or modes, outside a form too.

When not:

- More options than fit in sight: a select field, see [Choices](#choices).
- Any number of the options: a [checkbox group](#checkbox-group).
- On or off: a [switch](#switch).

## Features

- **Options as data**: `options`, each with a label, a description and `disabled`. See
  [Options](#radio-group/options).
- **In a row**: `orientation="horizontal"`. See [In a row](#radio-group/in-a-row).
- **Segmented**: the options as the segments of one control, the chosen one in the accent. See
  [Segmented](#radio-group/segmented).
- **In a form**: its `value` under its `name`; `required` asks for one. See [In a form](#radio-group/in-a-form).

## Keyboard

The group is one tab stop.

| Key        | What it does                            |
| ---------- | --------------------------------------- |
| Arrow keys | Chooses the next or the previous option |
| Space      | Chooses the focused option              |

## Good to know

- A group without a value has none chosen (`''`); once the user chose, they cannot go back to none.
- Segmented, the options' descriptions are not shown.
- The radios are the browser's own, so the keys are its keys.
