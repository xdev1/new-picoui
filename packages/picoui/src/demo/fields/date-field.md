# Date field

A field for dates and times, with a calendar in a popup. Its value is always a text (`2026-12-04`), whatever the
language shows.

## Date

The user types the date as the language writes it, or picks it in the calendar.

```html example
<ui-date-field label="Start" placeholder="Pick a day" style="max-width: 24rem"></ui-date-field>
<p>Value: <output>none</output></p>
```

```ts example
import '@local/picoui/date-field';

const field = document.querySelector('ui-date-field')!;
const output = document.querySelector('output')!;

field.addEventListener('change', () => {
  output.value = field.value || 'none';
});
```

```tsx example
import { useState } from 'react';

import { DateField } from '@local/picoui/react';

function Example() {
  const [start, setStart] = useState('');

  return (
    <>
      <DateField
        label="Start"
        placeholder="Pick a day"
        value={start}
        onChange={setStart}
        style={{ maxWidth: '24rem' }}
      />
      <p>
        Value: <output>{start || 'none'}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DateField } from '@local/picoui/vue';

const start = ref('');
</script>

<template>
  <DateField v-model="start" label="Start" placeholder="Pick a day" style="max-width: 24rem" />
  <p>Value: <output>{{ start || 'none' }}</output></p>
</template>
```

## Time

With `selection-mode="dateTime"` the day has a time, with `time` there is only that.

```html example
<form class="app-form">
  <ui-date-field name="meeting" label="Meeting" selection-mode="dateTime" value="2026-12-04T14:30"></ui-date-field>
  <ui-date-field name="alarm" label="Alarm" selection-mode="time" value="06:45"></ui-date-field>
</form>
```

```tsx example
import { useState } from 'react';

import { DateField } from '@local/picoui/react';

function Example() {
  const [meeting, setMeeting] = useState('2026-12-04T14:30');
  const [alarm, setAlarm] = useState('06:45');

  return (
    <form className="app-form">
      <DateField label="Meeting" selectionMode="dateTime" value={meeting} onChange={setMeeting} />
      <DateField label="Alarm" selectionMode="time" value={alarm} onChange={setAlarm} />
    </form>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DateField } from '@local/picoui/vue';

const meeting = ref('2026-12-04T14:30');
const alarm = ref('06:45');
</script>

<template>
  <form class="app-form">
    <DateField v-model="meeting" label="Meeting" selection-mode="dateTime" />
    <DateField v-model="alarm" label="Alarm" selection-mode="time" />
  </form>
</template>
```

## Ranges and several dates

A range is its two ends, separated by a comma, and so are several dates. `max-sheet-count` shows up to three months side
by side.

```html example
<form class="app-form">
  <ui-date-field name="vacation" label="Vacation" selection-mode="dateRange" max-sheet-count="2"></ui-date-field>
  <ui-date-field name="hours" label="Office hours" selection-mode="timeRange" value="08:00,17:00"></ui-date-field>
  <ui-date-field name="days" label="Days off" selection-mode="dates"></ui-date-field>
</form>
```

```tsx example
import { useState } from 'react';

import { DateField } from '@local/picoui/react';

function Example() {
  const [hours, setHours] = useState('08:00,17:00');

  return (
    <form className="app-form">
      <DateField name="vacation" label="Vacation" selectionMode="dateRange" maxSheetCount={2} />
      <DateField name="hours" label="Office hours" selectionMode="timeRange" value={hours} onChange={setHours} />
      <DateField name="days" label="Days off" selectionMode="dates" />
    </form>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DateField } from '@local/picoui/vue';

const hours = ref('08:00,17:00');
</script>

<template>
  <form class="app-form">
    <DateField name="vacation" label="Vacation" selection-mode="dateRange" :max-sheet-count="2" />
    <DateField v-model="hours" name="hours" label="Office hours" selection-mode="timeRange" />
    <DateField name="days" label="Days off" selection-mode="dates" />
  </form>
</template>
```

## Weeks, months, quarters, years

Each of them is a selection mode too, also as a range (`monthRange`) or several (`months`).

```html example
<form class="app-form">
  <ui-date-field name="week" label="Week" selection-mode="week"></ui-date-field>
  <ui-date-field name="month" label="Month" selection-mode="month"></ui-date-field>
  <ui-date-field name="quarter" label="Quarter" selection-mode="quarter"></ui-date-field>
  <ui-date-field name="year" label="Year" selection-mode="year"></ui-date-field>
</form>
```

```tsx example
import { DateField } from '@local/picoui/react';

<form className="app-form">
  <DateField name="week" label="Week" selectionMode="week" />
  <DateField name="month" label="Month" selectionMode="month" />
  <DateField name="quarter" label="Quarter" selectionMode="quarter" />
  <DateField name="year" label="Year" selectionMode="year" />
</form>;
```

```vue example
<script setup lang="ts">
import { DateField } from '@local/picoui/vue';
</script>

<template>
  <form class="app-form">
    <DateField name="week" label="Week" selection-mode="week" />
    <DateField name="month" label="Month" selection-mode="month" />
    <DateField name="quarter" label="Quarter" selection-mode="quarter" />
    <DateField name="year" label="Year" selection-mode="year" />
  </form>
</template>
```

## Limits and validation

`min-date` and `max-date` are the first and the last day to pick; a typed one beyond them has its message. `required`
asks for a date when the form is submitted.

```html example
<form class="app-form">
  <ui-date-field
    name="day"
    label="A day in 2026"
    min-date="2026-01-01"
    max-date="2026-12-31"
    required
  ></ui-date-field>
  <div><ui-button variant="primary">Submit</ui-button></div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import '@local/picoui/button';
import '@local/picoui/date-field';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = String(new FormData(form).get('day'));
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, DateField } from '@local/picoui/react';

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(String(new FormData(event.currentTarget).get('day')));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <DateField name="day" label="A day in 2026" minDate="2026-01-01" maxDate="2026-12-31" required />
        <div>
          <Button variant="primary">Submit</Button>
        </div>
      </form>
      <p>
        Submitted: <output>{submitted}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, DateField } from '@local/picoui/vue';

const submitted = ref('nothing yet');

function submit(event: Event) {
  submitted.value = String(new FormData(event.target as HTMLFormElement).get('day'));
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <DateField name="day" label="A day in 2026" min-date="2026-01-01" max-date="2026-12-31" required />
    <div class="app-buttons">
      <Button variant="primary">Submit</Button>
    </div>
  </form>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```
