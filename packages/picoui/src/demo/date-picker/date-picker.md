# Date picker

The calendar behind the date field, on its own: always visible, in a container of the app. It is a function, not an
element: `createDatePicker()`. In a form, use the date field.

## Date

`render()` puts the picker into a container. A click picks a day, another one on it clears it; `onChange` gets the value
as text.

```html example only
<div class="app-calendar"></div>
<p>Value: <output>none</output></p>
```

```ts example
import { createDatePicker } from 'picoui/date-picker';

const output = document.querySelector('output')!;

const picker = createDatePicker({
  onChange: (value) => {
    output.value = value || 'none';
  },
});

picker.render(document.querySelector<HTMLElement>('.app-calendar')!);
```

## Selection modes

The `selectionMode` says what is picked: a date, a time, a week, a month, a quarter or a year, and one, several or a
range. The value is always a text.

```html example only
<ui-select-field label="Selection mode" value="week" required style="width: 14rem; margin-bottom: 1rem"></ui-select-field>
<div class="app-calendar"></div>
<p>Value: <output>none</output></p>
```

```ts example
import type { DatePickerSelectionMode } from 'picoui';
import { createDatePicker } from 'picoui/date-picker';
import 'picoui/select-field';

import { selectionModes } from './data.js';

const select = document.querySelector('ui-select-field')!;
const output = document.querySelector('output')!;

const picker = createDatePicker({
  selectionMode: 'week',
  onChange: (value) => {
    output.value = value || 'none';
  },
});

picker.render(document.querySelector<HTMLElement>('.app-calendar')!);

select.options = selectionModes.map((mode) => ({ value: mode, label: mode }));

select.addEventListener('change', () => {
  picker.update({ selectionMode: select.value as DatePickerSelectionMode });
  output.value = picker.value || 'none';
});
```

## Several sheets

With `maxSheetCount`, up to three months are side by side, as many as fit: for a range across them.

```html example only
<div class="app-calendar app-calendar--wide"></div>
<p>Value: <output>none</output></p>
```

```ts example
import { createDatePicker } from 'picoui/date-picker';

const output = document.querySelector('output')!;

const picker = createDatePicker({
  selectionMode: 'dateRange',
  maxSheetCount: 2,
  onChange: (value) => {
    output.value = value || 'none';
  },
});

picker.render(document.querySelector<HTMLElement>('.app-calendar')!);
```

## Limits

`minDate` and `maxDate` are the first and the last day to pick; `disableWeekends` leaves out the weekends. Here: a
working day in the next 60 days.

```html example only
<div class="app-calendar"></div>
```

```ts example
import { createDatePicker } from 'picoui/date-picker';

const today = Temporal.Now.plainDateISO();

const picker = createDatePicker({
  minDate: today,
  maxDate: today.add({ days: 60 }),
  disableWeekends: true,
});

picker.render(document.querySelector<HTMLElement>('.app-calendar')!);
```

## Display

What the sheets show is a property each, changed at any time by `update()`.

```html example only
<div class="app-row">
  <div class="app-calendar"></div>
  <div class="app-form">
    <ui-switch name="accentuateHeader" label="Accentuate the header"></ui-switch>
    <ui-switch name="highlightCurrent" label="Highlight today" checked></ui-switch>
    <ui-switch name="highlightWeekends" label="Highlight the weekends" checked></ui-switch>
    <ui-switch name="showWeekNumbers" label="Week numbers" checked></ui-switch>
    <ui-switch name="adjacentDays" label="Days of the adjacent months"></ui-switch>
  </div>
</div>
```

```ts example
import { createDatePicker } from 'picoui/date-picker';
import 'picoui/switch';

const picker = createDatePicker();
const switches = [...document.querySelectorAll('ui-switch')];

const isOn = (name: string) => switches.some((each) => each.name === name && each.checked);

function update() {
  picker.update({
    accentuateHeader: isOn('accentuateHeader'),
    highlightCurrent: isOn('highlightCurrent'),
    highlightWeekends: isOn('highlightWeekends'),
    showWeekNumbers: isOn('showWeekNumbers'),
    calendarSize: isOn('adjacentDays') ? 'default' : 'minimal',
  });
}

switches.forEach((each) => each.addEventListener('change', update));
update();
picker.render(document.querySelector<HTMLElement>('.app-calendar')!);
```

## In another language

The picker takes the app's `i18n` adapter: its names of months and days, the first day of the week and the order of a
date follow the locale. Without one, it is English. `germanI18n` is the app's, here with the messages of
`picoui/locales/date-picker/de.json`.

```html example only
<div class="app-calendar" lang="de"></div>
```

```ts example
import { createDatePicker } from 'picoui/date-picker';

import { germanI18n } from '../i18n.js';

const picker = createDatePicker({ i18n: germanI18n });

picker.render(document.querySelector<HTMLElement>('.app-calendar')!);
```

## Theme

`createDatePickerTheme()` gives the default theme with the app's own values on top.

```html example only
<div class="app-calendar"></div>
```

```ts example
import { createDatePicker, createDatePickerTheme } from 'picoui/date-picker';

const picker = createDatePicker({
  accentuateHeader: true,
  theme: createDatePickerTheme({
    buttonBorderRadius: '0',
    cellCurrentTextColor: 'light-dark(#0c8599, #3bc9db)',
    cellSelectedBackgroundColor: 'light-dark(#0c8599, #3bc9db)',
    cellSelectedHoverBackgroundColor: 'light-dark(#0b7285, #66d9e8)',
    focusRingColor: 'light-dark(#0c8599, #3bc9db)',
    headerAccentuatedBackgroundColor: 'light-dark(#0c8599, #3bc9db)',
    headerAccentuatedHoverBackgroundColor: 'light-dark(#0b7285, #66d9e8)',
  }),
});

picker.render(document.querySelector<HTMLElement>('.app-calendar')!);
```
