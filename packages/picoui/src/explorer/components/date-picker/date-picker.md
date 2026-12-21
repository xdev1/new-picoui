# Date picker

The calendar of the date field, on its own: always shown, in the page. Its value is always a text (`2026-12-04`). It is
not a form field: in a form, use the date field.

## Date

A click picks a day, another one on it clears it.

```html example
<ui-date-picker></ui-date-picker>
<p>Value: <output>none</output></p>
```

```ts example
import 'picoui/date-picker';

const picker = document.querySelector('ui-date-picker')!;
const output = document.querySelector('output')!;

picker.addEventListener('change', () => {
  output.value = picker.value || 'none';
});
```

```tsx example
import { useState } from 'react';

import { DatePicker } from 'picoui/react';

function Example() {
  const [day, setDay] = useState('');

  return (
    <>
      <DatePicker value={day} onChange={setDay} />
      <p>
        Value: <output>{day || 'none'}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DatePicker } from 'picoui/vue';

const day = ref('');
</script>

<template>
  <DatePicker v-model="day" />
  <p>Value: <output>{{ day || 'none' }}</output></p>
</template>
```

## Selection modes

The `selectionMode` says what is picked: a date, a time, a week, a month, a quarter or a year, and one, several or a
range. A value that does not fit the new mode is left out.

```html example
<ui-select-field label="Selection mode" value="week" required style="width: 14rem; margin-bottom: 1rem"></ui-select-field>
<ui-date-picker selection-mode="week"></ui-date-picker>
<p>Value: <output>none</output></p>
```

```ts example
import type { DatePickerSelectionMode } from 'picoui';
import 'picoui/date-picker';
import 'picoui/select-field';

import { selectionModes } from './data.js';

const select = document.querySelector('ui-select-field')!;
const picker = document.querySelector('ui-date-picker')!;
const output = document.querySelector('output')!;

select.options = selectionModes.map((mode) => ({ value: mode, label: mode }));

select.addEventListener('change', () => {
  picker.selectionMode = select.value as DatePickerSelectionMode;
  output.value = picker.value || 'none';
});

picker.addEventListener('change', () => {
  output.value = picker.value || 'none';
});
```

```tsx example
import { useState } from 'react';

import type { DatePickerSelectionMode } from 'picoui/react';
import { DatePicker, SelectField } from 'picoui/react';

import { selectionModes } from './data.js';

function Example() {
  const options = selectionModes.map((mode) => ({ value: mode, label: mode }));
  const [mode, setMode] = useState<DatePickerSelectionMode>('week');
  const [value, setValue] = useState('');

  return (
    <>
      <SelectField
        label="Selection mode"
        options={options}
        value={mode}
        onChange={([value]) => setMode((value ?? 'week') as DatePickerSelectionMode)}
        required
        style={{ width: '14rem', marginBottom: '1rem' }}
      />
      <DatePicker selectionMode={mode} value={value} onChange={setValue} />
      <p>
        Value: <output>{value || 'none'}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { DatePickerSelectionMode } from 'picoui/vue';
import { DatePicker, SelectField } from 'picoui/vue';

import { selectionModes } from './data.js';

const options = selectionModes.map((mode) => ({ value: mode, label: mode }));
const mode = ref<DatePickerSelectionMode>('week');
const value = ref('');
</script>

<template>
  <SelectField
    v-model="mode"
    label="Selection mode"
    :options="options"
    required
    style="width: 14rem; margin-bottom: 1rem"
  />
  <DatePicker v-model="value" :selection-mode="mode" />
  <p>Value: <output>{{ value || 'none' }}</output></p>
</template>
```

## Several sheets

With `maxSheetCount`, up to three months are side by side, as many as fit: for a range across them.

```html example
<ui-date-picker selection-mode="dateRange" max-sheet-count="2"></ui-date-picker>
<p>Value: <output>none</output></p>
```

```ts example
import 'picoui/date-picker';

const picker = document.querySelector('ui-date-picker')!;
const output = document.querySelector('output')!;

picker.addEventListener('change', () => {
  output.value = picker.value || 'none';
});
```

```tsx example
import { useState } from 'react';

import { DatePicker } from 'picoui/react';

function Example() {
  const [range, setRange] = useState('');

  return (
    <>
      <DatePicker selectionMode="dateRange" maxSheetCount={2} value={range} onChange={setRange} />
      <p>
        Value: <output>{range || 'none'}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DatePicker } from 'picoui/vue';

const range = ref('');
</script>

<template>
  <DatePicker v-model="range" selection-mode="dateRange" :max-sheet-count="2" />
  <p>Value: <output>{{ range || 'none' }}</output></p>
</template>
```

## Limits

`minDate` and `maxDate` are the first and the last day to pick (`2026-01-01`); `disableWeekends` leaves out the weekends.
Here: a working day in the next 60 days.

```html example
<ui-date-picker disable-weekends></ui-date-picker>
```

```ts example
import 'picoui/date-picker';

const picker = document.querySelector('ui-date-picker')!;
const today = Temporal.Now.plainDateISO();

picker.minDate = today.toString();
picker.maxDate = today.add({ days: 60 }).toString();
```

```tsx example
import { DatePicker } from 'picoui/react';

function Example() {
  const today = Temporal.Now.plainDateISO();

  return (
    <DatePicker
      minDate={today.toString()}
      maxDate={today.add({ days: 60 }).toString()}
      disableWeekends
    />
  );
}
```

```vue example
<script setup lang="ts">
import { DatePicker } from 'picoui/vue';

const today = Temporal.Now.plainDateISO();
</script>

<template>
  <DatePicker :min-date="today.toString()" :max-date="today.add({ days: 60 }).toString()" disable-weekends />
</template>
```

## Display

What the sheets show is a property each, changed at any time.

```html example
<div class="app-row">
  <ui-date-picker highlight-current highlight-weekends show-week-numbers style="width: 18rem"></ui-date-picker>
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
import 'picoui/date-picker';
import 'picoui/switch';

const picker = document.querySelector('ui-date-picker')!;
const switches = [...document.querySelectorAll('ui-switch')];

const isOn = (name: string) => switches.some((each) => each.name === name && each.checked);

function update() {
  picker.accentuateHeader = isOn('accentuateHeader');
  picker.highlightCurrent = isOn('highlightCurrent');
  picker.highlightWeekends = isOn('highlightWeekends');
  picker.showWeekNumbers = isOn('showWeekNumbers');
  picker.calendarSize = isOn('adjacentDays') ? 'default' : 'minimal';
}

switches.forEach((each) => each.addEventListener('change', update));
```

```tsx example
import { useState } from 'react';

import { DatePicker, Switch } from 'picoui/react';

function Example() {
  const [accentuateHeader, setAccentuateHeader] = useState(false);
  const [highlightCurrent, setHighlightCurrent] = useState(true);
  const [highlightWeekends, setHighlightWeekends] = useState(true);
  const [showWeekNumbers, setShowWeekNumbers] = useState(true);
  const [adjacentDays, setAdjacentDays] = useState(false);

  return (
    <div className="app-row">
      <DatePicker
        accentuateHeader={accentuateHeader}
        highlightCurrent={highlightCurrent}
        highlightWeekends={highlightWeekends}
        showWeekNumbers={showWeekNumbers}
        calendarSize={adjacentDays ? 'default' : 'minimal'}
        style={{ width: '18rem' }}
      />
      <div className="app-form">
        <Switch label="Accentuate the header" checked={accentuateHeader} onChange={setAccentuateHeader} />
        <Switch label="Highlight today" checked={highlightCurrent} onChange={setHighlightCurrent} />
        <Switch label="Highlight the weekends" checked={highlightWeekends} onChange={setHighlightWeekends} />
        <Switch label="Week numbers" checked={showWeekNumbers} onChange={setShowWeekNumbers} />
        <Switch label="Days of the adjacent months" checked={adjacentDays} onChange={setAdjacentDays} />
      </div>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DatePicker, Switch } from 'picoui/vue';

const accentuateHeader = ref(false);
const highlightCurrent = ref(true);
const highlightWeekends = ref(true);
const showWeekNumbers = ref(true);
const adjacentDays = ref(false);
</script>

<template>
  <div class="app-row">
    <DatePicker
      :accentuate-header="accentuateHeader"
      :highlight-current="highlightCurrent"
      :highlight-weekends="highlightWeekends"
      :show-week-numbers="showWeekNumbers"
      :calendar-size="adjacentDays ? 'default' : 'minimal'"
      style="width: 18rem"
    />
    <div class="app-form">
      <Switch v-model="accentuateHeader" label="Accentuate the header" />
      <Switch v-model="highlightCurrent" label="Highlight today" />
      <Switch v-model="highlightWeekends" label="Highlight the weekends" />
      <Switch v-model="showWeekNumbers" label="Week numbers" />
      <Switch v-model="adjacentDays" label="Days of the adjacent months" />
    </div>
  </div>
</template>
```

## In another language

The names of the months and days, the first day of the week and the order of a date are in the language of the app
root. `germanI18n` is the app's `I18nAdapter`, here with the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <ui-date-picker show-week-numbers></ui-date-picker>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/date-picker';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;
```

```tsx example
import { AppRoot, DatePicker } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

<AppRoot i18n={germanI18n}>
  <DatePicker showWeekNumbers />
</AppRoot>;
```

```vue example
<script setup lang="ts">
import { AppRoot, DatePicker } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <DatePicker show-week-numbers />
  </AppRoot>
</template>
```

## Another calendar

With `calendar`, the sheets are another calendar system's: its months and its years. A picked day is still the same
text (`2026-12-04`); a month and a year are the calendar's own (`1405-09`).

```html example
<ui-date-picker calendar="persian" value="2026-12-04"></ui-date-picker>
<p>Value: <output>2026-12-04</output></p>
```

```ts example
import 'picoui/date-picker';

const picker = document.querySelector('ui-date-picker')!;
const output = document.querySelector('output')!;

picker.addEventListener('change', () => {
  output.value = picker.value || 'none';
});
```

```tsx example
import { useState } from 'react';

import { DatePicker } from 'picoui/react';

function Example() {
  const [day, setDay] = useState('2026-12-04');

  return (
    <>
      <DatePicker calendar="persian" value={day} onChange={setDay} />
      <p>
        Value: <output>{day || 'none'}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DatePicker } from 'picoui/vue';

const day = ref('2026-12-04');
</script>

<template>
  <DatePicker v-model="day" calendar="persian" />
  <p>
    Value: <output>{{ day || 'none' }}</output>
  </p>
</template>
```

## Theme

Its look is the app root's theme, like every element's: here its accent and its buttons' corners.

```html example
<ui-app-root>
  <ui-date-picker accentuate-header highlight-current></ui-date-picker>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/date-picker';
import { createTheme } from 'picoui/themes';

document.querySelector('ui-app-root')!.theme = createTheme({
  accentColor: 'light-dark(#0c8599, #3bc9db)',
  buttonBorderRadius: '0',
});
```

```tsx example
import { AppRoot, DatePicker } from 'picoui/react';
import { createTheme } from 'picoui/themes';

function Example() {
  const theme = createTheme({
    accentColor: 'light-dark(#0c8599, #3bc9db)',
    buttonBorderRadius: '0',
  });

  return (
    <AppRoot theme={theme}>
      <DatePicker accentuateHeader highlightCurrent />
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { AppRoot, DatePicker } from 'picoui/vue';
import { createTheme } from 'picoui/themes';

const theme = createTheme({
  accentColor: 'light-dark(#0c8599, #3bc9db)',
  buttonBorderRadius: '0',
});
</script>

<template>
  <AppRoot :theme="theme">
    <DatePicker accentuate-header highlight-current />
  </AppRoot>
</template>
```
