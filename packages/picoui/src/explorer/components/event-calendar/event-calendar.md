# Event calendar

A calendar of events: a month, a week, a day or a list of them. The user sees an event's details, moves events and
creates new ones.

## Views

`view` is `month` (the default), `week`, `day` or `list`; the user may choose another one. `views` says which there are: here
without the list. A click on a day's number opens the day.

```html example
<ui-event-calendar></ui-event-calendar>
```

```ts example
import 'picoui/event-calendar';

import { teamEvents } from './data.js';

const calendar = document.querySelector('ui-event-calendar')!;

calendar.views = ['month', 'week', 'day'];
calendar.events = teamEvents;
```

```tsx example
import type { EventCalendarView } from 'picoui/react';
import { EventCalendar } from 'picoui/react';

import { teamEvents } from './data.js';

const views: EventCalendarView[] = ['month', 'week', 'day'];

function Example() {
  return <EventCalendar events={teamEvents} views={views} />;
}
```

```vue example
<script setup lang="ts">
import type { EventCalendarView } from 'picoui/vue';
import { EventCalendar } from 'picoui/vue';

import { teamEvents } from './data.js';

const views: EventCalendarView[] = ['month', 'week', 'day'];
</script>

<template>
  <EventCalendar :events="teamEvents" :views="views" />
</template>
```

## Events

The text of `start` says what an event is: a day is a whole day (its `end` the last day, included), a time an event of
hours. A `color`, an `icon` and a `description` are optional.

```html example
<ui-event-calendar view="week" day-start="8" day-end="18"></ui-event-calendar>
```

```ts example
import 'picoui/event-calendar';

import { icons } from '../../icons.js';
import { colors, dayFrom } from './data.js';

const calendar = document.querySelector('ui-event-calendar')!;

calendar.events = [
  {
    id: 'fair',
    title: 'Trade fair',
    start: dayFrom(1),
    end: dayFrom(3),
    color: colors.green,
  },
  {
    id: 'call',
    title: 'Call',
    start: `${dayFrom(0)}T10:00`,
    end: `${dayFrom(0)}T10:30`,
  },
  {
    id: 'board',
    title: 'Board meeting',
    start: `${dayFrom(2)}T13:00`,
    end: `${dayFrom(2)}T15:30`,
    description: 'Room Berlin',
    icon: icons.bell,
    color: colors.violet,
  },
];
```

```tsx example
import type { CalendarEvent } from 'picoui/react';
import { EventCalendar } from 'picoui/react';

import { icons } from '../../icons.js';
import { colors, dayFrom } from './data.js';

const events: CalendarEvent[] = [
  {
    id: 'fair',
    title: 'Trade fair',
    start: dayFrom(1),
    end: dayFrom(3),
    color: colors.green,
  },
  {
    id: 'call',
    title: 'Call',
    start: `${dayFrom(0)}T10:00`,
    end: `${dayFrom(0)}T10:30`,
  },
  {
    id: 'board',
    title: 'Board meeting',
    start: `${dayFrom(2)}T13:00`,
    end: `${dayFrom(2)}T15:30`,
    description: 'Room Berlin',
    icon: icons.bell,
    color: colors.violet,
  },
];

function Example() {
  return <EventCalendar events={events} view="week" dayStart={8} dayEnd={18} />;
}
```

```vue example
<script setup lang="ts">
import type { CalendarEvent } from 'picoui/vue';
import { EventCalendar } from 'picoui/vue';

import { icons } from '../../icons.js';
import { colors, dayFrom } from './data.js';

const events: CalendarEvent[] = [
  {
    id: 'fair',
    title: 'Trade fair',
    start: dayFrom(1),
    end: dayFrom(3),
    color: colors.green,
  },
  {
    id: 'call',
    title: 'Call',
    start: `${dayFrom(0)}T10:00`,
    end: `${dayFrom(0)}T10:30`,
  },
  {
    id: 'board',
    title: 'Board meeting',
    start: `${dayFrom(2)}T13:00`,
    end: `${dayFrom(2)}T15:30`,
    description: 'Room Berlin',
    icon: icons.bell,
    color: colors.violet,
  },
];
</script>

<template>
  <EventCalendar :events="events" view="week" :day-start="8" :day-end="18" />
</template>
```

## Moving events

With `editable` the user drags events and pulls their ends; the keyboard does it with Alt and the arrows (with Shift the
end). `change` has the event as it is now and as it was. An event that is `fixed` stays: here the board meeting.

```html example
<ui-event-calendar view="week" day-start="8" day-end="18" minute-step="15" editable></ui-event-calendar>
<ui-text>Nothing moved yet</ui-text>
```

```ts example
import 'picoui/event-calendar';
import 'picoui/text';

import { teamEvents } from './data.js';

const calendar = document.querySelector('ui-event-calendar')!;
const moved = document.querySelector('ui-text')!;

calendar.events = teamEvents;

calendar.addEventListener('change', ({ detail: { event } }) => {
  moved.textContent = `${event.title}: ${event.start}`;
});
```

```tsx example
import { useState } from 'react';

import type { CalendarEvent } from 'picoui/react';
import { EventCalendar, Text } from 'picoui/react';

import { teamEvents } from './data.js';

function Example() {
  const [events, setEvents] = useState(teamEvents);
  const [moved, setMoved] = useState('Nothing moved yet');

  const move = (event: CalendarEvent) => {
    setEvents((all) => all.map((each) => (each.id === event.id ? event : each)));
    setMoved(`${event.title}: ${event.start}`);
  };

  return (
    <>
      <EventCalendar
        view="week"
        dayStart={8}
        dayEnd={18}
        minuteStep={15}
        editable
        events={events}
        onChange={move}
      />
      <Text>{moved}</Text>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { CalendarChangeDetail, CalendarEvent } from 'picoui/vue';
import { EventCalendar, Text } from 'picoui/vue';

import { teamEvents } from './data.js';

const events = ref<readonly CalendarEvent[]>(teamEvents);
const moved = ref('Nothing moved yet');

function onChange({ detail: { event } }: CustomEvent<CalendarChangeDetail>) {
  moved.value = `${event.title}: ${event.start}`;
}
</script>

<template>
  <EventCalendar
    v-model:events="events"
    view="week"
    :day-start="8"
    :day-end="18"
    :minute-step="15"
    editable
    @change="onChange"
  />
  <Text>{{ moved }}</Text>
</template>
```

## New events

With `creatable` the user chooses a free time: a click, or a stretch by dragging. `create` has the time; the app makes the
event, here after asking for its title.

```html example
<ui-event-calendar view="week" day-start="8" day-end="18" creatable></ui-event-calendar>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/event-calendar';

const calendar = document.querySelector('ui-event-calendar')!;
const dialogs = new DialogsController(calendar);

calendar.addEventListener('create', async ({ detail }) => {
  const answer = await dialogs.prompt({ title: 'New event', label: 'Title', required: true });

  if (!answer.canceled) {
    calendar.events = [...calendar.events, { id: crypto.randomUUID(), title: answer.value, ...detail }];
  }
});
```

```tsx example
import { useState } from 'react';

import type { CalendarCreateDetail, CalendarEvent } from 'picoui/react';
import { EventCalendar, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();
  const [events, setEvents] = useState<readonly CalendarEvent[]>([]);

  const create = async (time: CalendarCreateDetail) => {
    const answer = await dialogs.prompt({ title: 'New event', label: 'Title', required: true });

    if (!answer.canceled) {
      setEvents((all) => [...all, { id: crypto.randomUUID(), title: answer.value, ...time }]);
    }
  };

  return <EventCalendar view="week" dayStart={8} dayEnd={18} creatable events={events} onCreate={create} />;
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { CalendarCreateDetail, CalendarEvent } from 'picoui/vue';
import { EventCalendar, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
const events = ref<CalendarEvent[]>([]);

async function create(time: CalendarCreateDetail) {
  const answer = await dialogs.prompt({ title: 'New event', label: 'Title', required: true });

  if (!answer.canceled) {
    events.value = [...events.value, { id: crypto.randomUUID(), title: answer.value, ...time }];
  }
}
</script>

<template>
  <EventCalendar :events="events" view="week" :day-start="8" :day-end="18" creatable @create="create" />
</template>
```

## Details

A click on an event shows its title, its time and its description. The slot `details-actions` adds buttons below them; the
slot `details` replaces them by the app's own content. An app that opens a dialog instead cancels `select`.

```html example
<ui-event-calendar>
  <ui-button type="button" size="small" variant="danger" slot="details-actions">Delete</ui-button>
</ui-event-calendar>
```

```ts example
import 'picoui/button';
import 'picoui/event-calendar';

import { teamEvents } from './data.js';

const calendar = document.querySelector('ui-event-calendar')!;

calendar.events = teamEvents;

document.querySelector('ui-button')!.addEventListener('click', () => {
  calendar.events = calendar.events.filter((event) => event.id !== calendar.selected);
  calendar.selected = '';
});
```

```tsx example
import { useState } from 'react';

import { Button, EventCalendar } from 'picoui/react';

import { teamEvents } from './data.js';

function Example() {
  const [events, setEvents] = useState(teamEvents);
  const [selected, setSelected] = useState('');

  const remove = () => {
    setEvents((all) => all.filter((event) => event.id !== selected));
    setSelected('');
  };

  return (
    <EventCalendar
      events={events}
      selected={selected}
      onToggle={setSelected}
      detailsActions={<Button type="button" size="small" variant="danger" onClick={remove}>Delete</Button>}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { CalendarEvent } from 'picoui/vue';
import { Button, EventCalendar } from 'picoui/vue';

import { teamEvents } from './data.js';

const events = ref<readonly CalendarEvent[]>(teamEvents);
const selected = ref('');

function remove() {
  events.value = events.value.filter((event) => event.id !== selected.value);
  selected.value = '';
}
</script>

<template>
  <EventCalendar v-model:selected="selected" :events="events">
    <template #details-actions>
      <Button type="button" size="small" variant="danger" @click="remove">Delete</Button>
    </template>
  </EventCalendar>
</template>
```

## Event menu

A right click on an event opens its menu (from the keyboard the ContextMenu key or Shift+F10); its details have the same
entries behind a "⋯". The app gives them per event; an event without entries has no menu.

```html example
<ui-event-calendar></ui-event-calendar>
```

```ts example
import 'picoui/event-calendar';

import { teamEvents } from './data.js';

const calendar = document.querySelector('ui-event-calendar')!;

calendar.events = teamEvents;

calendar.eventMenu = (event) => [
  {
    label: 'Duplicate',
    onSelect: () => {
      calendar.events = [...calendar.events, { ...event, id: crypto.randomUUID() }];
    },
  },
  {
    label: 'Delete',
    danger: true,
    disabled: event.fixed === true,
    onSelect: () => {
      calendar.events = calendar.events.filter((each) => each.id !== event.id);
    },
  },
];
```

```tsx example
import { useState } from 'react';

import type { CalendarEvent } from 'picoui/react';
import { EventCalendar } from 'picoui/react';

import { teamEvents } from './data.js';

function Example() {
  const [events, setEvents] = useState(teamEvents);

  const menuOf = (event: CalendarEvent) => [
    {
      label: 'Duplicate',
      onSelect: () => setEvents((all) => [...all, { ...event, id: crypto.randomUUID() }]),
    },
    {
      label: 'Delete',
      danger: true,
      disabled: event.fixed === true,
      onSelect: () => setEvents((all) => all.filter((each) => each.id !== event.id)),
    },
  ];

  return <EventCalendar events={events} eventMenu={menuOf} />;
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { CalendarEvent } from 'picoui/vue';
import { EventCalendar } from 'picoui/vue';

import { teamEvents } from './data.js';

const events = ref<readonly CalendarEvent[]>(teamEvents);

const menuOf = (event: CalendarEvent) => [
  {
    label: 'Duplicate',
    onSelect: () => {
      events.value = [...events.value, { ...event, id: crypto.randomUUID() }];
    },
  },
  {
    label: 'Delete',
    danger: true,
    disabled: event.fixed === true,
    onSelect: () => {
      events.value = events.value.filter((each) => each.id !== event.id);
    },
  },
];
</script>

<template>
  <EventCalendar :events="events" :event-menu="menuOf" />
</template>
```

## Loaded events

`load` gives the events of the days shown, whenever the user goes to others; a request that is no longer needed is
aborted. The made-up server takes a moment.

```html example
<ui-event-calendar></ui-event-calendar>
```

```ts example
import 'picoui/event-calendar';

import { loadEvents } from './server.js';

document.querySelector('ui-event-calendar')!.load = (range, signal) => loadEvents(range, signal);
```

```tsx example
import { EventCalendar } from 'picoui/react';

import { loadEvents } from './server.js';

function Example() {
  return <EventCalendar load={loadEvents} />;
}
```

```vue example
<script setup lang="ts">
import { EventCalendar } from 'picoui/vue';

import { loadEvents } from './server.js';
</script>

<template>
  <EventCalendar :load="loadEvents" />
</template>
```

## Background events

An event with `background` is a ground behind the others: a holiday, a time that is closed. It is not chosen or moved.

```html example
<ui-event-calendar view="week" day-start="8" day-end="18"></ui-event-calendar>
```

```ts example
import 'picoui/event-calendar';

import { colors, dayFrom } from './data.js';

const calendar = document.querySelector('ui-event-calendar')!;

calendar.events = [
  {
    id: 'holiday',
    title: 'Holiday',
    start: dayFrom(4),
    color: colors.red,
    background: true,
  },
  {
    id: 'focus',
    title: 'Focus time',
    start: `${dayFrom(1)}T13:00`,
    end: `${dayFrom(1)}T17:00`,
    color: colors.green,
    background: true,
  },
  {
    id: 'call',
    title: 'Call',
    start: `${dayFrom(1)}T14:00`,
    end: `${dayFrom(1)}T15:00`,
  },
];
```

```tsx example
import type { CalendarEvent } from 'picoui/react';
import { EventCalendar } from 'picoui/react';

import { colors, dayFrom } from './data.js';

const events: CalendarEvent[] = [
  {
    id: 'holiday',
    title: 'Holiday',
    start: dayFrom(4),
    color: colors.red,
    background: true,
  },
  {
    id: 'focus',
    title: 'Focus time',
    start: `${dayFrom(1)}T13:00`,
    end: `${dayFrom(1)}T17:00`,
    color: colors.green,
    background: true,
  },
  {
    id: 'call',
    title: 'Call',
    start: `${dayFrom(1)}T14:00`,
    end: `${dayFrom(1)}T15:00`,
  },
];

function Example() {
  return <EventCalendar events={events} view="week" dayStart={8} dayEnd={18} />;
}
```

```vue example
<script setup lang="ts">
import type { CalendarEvent } from 'picoui/vue';
import { EventCalendar } from 'picoui/vue';

import { colors, dayFrom } from './data.js';

const events: CalendarEvent[] = [
  {
    id: 'holiday',
    title: 'Holiday',
    start: dayFrom(4),
    color: colors.red,
    background: true,
  },
  {
    id: 'focus',
    title: 'Focus time',
    start: `${dayFrom(1)}T13:00`,
    end: `${dayFrom(1)}T17:00`,
    color: colors.green,
    background: true,
  },
  {
    id: 'call',
    title: 'Call',
    start: `${dayFrom(1)}T14:00`,
    end: `${dayFrom(1)}T15:00`,
  },
];
</script>

<template>
  <EventCalendar :events="events" view="week" :day-start="8" :day-end="18" />
</template>
```

## Working week

Only the hours from `day-start` to `day-end`, no weekend, and the number of the week. An event outside of these hours makes
the day longer.

```html example
<ui-event-calendar view="week" day-start="8" day-end="17" hide-weekends show-week-numbers></ui-event-calendar>
```

```ts example
import 'picoui/event-calendar';

import { teamEvents } from './data.js';

document.querySelector('ui-event-calendar')!.events = teamEvents;
```

```tsx example
import { EventCalendar } from 'picoui/react';

import { teamEvents } from './data.js';

function Example() {
  return <EventCalendar view="week" dayStart={8} dayEnd={17} hideWeekends showWeekNumbers events={teamEvents} />;
}
```

```vue example
<script setup lang="ts">
import { EventCalendar } from 'picoui/vue';

import { teamEvents } from './data.js';
</script>

<template>
  <EventCalendar
    :events="teamEvents"
    view="week"
    :day-start="8"
    :day-end="17"
    hide-weekends
    show-week-numbers
  />
</template>
```

## Time zone

An event with an offset (or `Z`) is a moment, shown in the `time-zone`, by default the browser's. One without an offset is at
the same time in every zone.

```html example
<ui-event-calendar view="week" time-zone="Asia/Tokyo"></ui-event-calendar>
```

```ts example
import 'picoui/event-calendar';

import { dayFrom } from './data.js';

const calendar = document.querySelector('ui-event-calendar')!;

calendar.events = [
  {
    id: 'moment',
    title: 'Call at 00:00 UTC',
    start: `${dayFrom(1)}T00:00:00Z`,
    end: `${dayFrom(1)}T01:00:00Z`,
  },
  {
    id: 'local',
    title: 'Lunch at noon',
    start: `${dayFrom(2)}T12:00`,
    end: `${dayFrom(2)}T13:00`,
  },
];
```

```tsx example
import type { CalendarEvent } from 'picoui/react';
import { EventCalendar } from 'picoui/react';

import { dayFrom } from './data.js';

const events: CalendarEvent[] = [
  {
    id: 'moment',
    title: 'Call at 00:00 UTC',
    start: `${dayFrom(1)}T00:00:00Z`,
    end: `${dayFrom(1)}T01:00:00Z`,
  },
  {
    id: 'local',
    title: 'Lunch at noon',
    start: `${dayFrom(2)}T12:00`,
    end: `${dayFrom(2)}T13:00`,
  },
];

function Example() {
  return <EventCalendar events={events} view="week" timeZone="Asia/Tokyo" />;
}
```

```vue example
<script setup lang="ts">
import type { CalendarEvent } from 'picoui/vue';
import { EventCalendar } from 'picoui/vue';

import { dayFrom } from './data.js';

const events: CalendarEvent[] = [
  {
    id: 'moment',
    title: 'Call at 00:00 UTC',
    start: `${dayFrom(1)}T00:00:00Z`,
    end: `${dayFrom(1)}T01:00:00Z`,
  },
  {
    id: 'local',
    title: 'Lunch at noon',
    start: `${dayFrom(2)}T12:00`,
    end: `${dayFrom(2)}T13:00`,
  },
];
</script>

<template>
  <EventCalendar :events="events" view="week" time-zone="Asia/Tokyo" />
</template>
```

## In another language

The texts, the names of the days, the times and the first day of the week follow the app root's adapter.

```html example
<ui-app-root>
  <ui-event-calendar></ui-event-calendar>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/event-calendar';

import { germanI18n } from '../../i18n.js';
import { teamEvents } from './data.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;
document.querySelector('ui-event-calendar')!.events = teamEvents;
```

```tsx example
import { AppRoot, EventCalendar } from 'picoui/react';

import { germanI18n } from '../../i18n.js';
import { teamEvents } from './data.js';

function Example() {
  return (
    <AppRoot i18n={germanI18n}>
      <EventCalendar events={teamEvents} />
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { AppRoot, EventCalendar } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
import { teamEvents } from './data.js';
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <EventCalendar :events="teamEvents" />
  </AppRoot>
</template>
```
