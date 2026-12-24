# Meter

A bar that shows how much of something is used or reached. Only a display.

## Label and value

The `label` says what the bar measures, the value's text how much it is, in the app's words and units. The bar is the
`value` as a part of `max` (100 by default).

```html example
<ui-stack>
  <ui-meter label="Website relaunch" value="118" max="160" value-text="118 of 160 h"></ui-meter>
  <ui-meter label="Disk space" value="42" value-text="42%"></ui-meter>
</ui-stack>
```

```tsx example
import { Meter, Stack } from 'picoui/react';

<Stack>
  <Meter label="Website relaunch" value={118} max={160} valueText="118 of 160 h" />
  <Meter label="Disk space" value={42} valueText="42%" />
</Stack>;
```

```vue example
<script setup lang="ts">
import { Meter, Stack } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Meter label="Website relaunch" :value="118" :max="160" value-text="118 of 160 h" />
    <Meter label="Disk space" :value="42" value-text="42%" />
  </Stack>
</template>
```

## Tones

The `tone` is the color: `info` (the default), `neutral`, `success`, `warning` or `danger`. The app chooses it: a high value
is good for a target and bad for a budget.

```html example
<ui-stack>
  <ui-meter label="Mobile app" value="86" max="240" value-text="86 of 240 h"></ui-meter>
  <ui-meter label="Archive" value="60" value-text="60%" tone="neutral"></ui-meter>
  <ui-meter label="Weekly target" value="40" max="40" value-text="40 of 40 h" tone="success"></ui-meter>
  <ui-meter label="Trade fair" value="37" max="40" value-text="37 of 40 h" tone="warning"></ui-meter>
  <ui-meter label="Support" value="23" max="20" value-text="23 of 20 h, 3 h over" tone="danger"></ui-meter>
</ui-stack>
```

```tsx example
import { Meter, Stack } from 'picoui/react';

<Stack>
  <Meter label="Mobile app" value={86} max={240} valueText="86 of 240 h" />
  <Meter label="Archive" value={60} valueText="60%" tone="neutral" />
  <Meter label="Weekly target" value={40} max={40} valueText="40 of 40 h" tone="success" />
  <Meter label="Trade fair" value={37} max={40} valueText="37 of 40 h" tone="warning" />
  <Meter label="Support" value={23} max={20} valueText="23 of 20 h, 3 h over" tone="danger" />
</Stack>;
```

```vue example
<script setup lang="ts">
import { Meter, Stack } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Meter label="Mobile app" :value="86" :max="240" value-text="86 of 240 h" />
    <Meter label="Archive" :value="60" value-text="60%" tone="neutral" />
    <Meter label="Weekly target" :value="40" :max="40" value-text="40 of 40 h" tone="success" />
    <Meter label="Trade fair" :value="37" :max="40" value-text="37 of 40 h" tone="warning" />
    <Meter label="Support" :value="23" :max="20" value-text="23 of 20 h, 3 h over" tone="danger" />
  </Stack>
</template>
```

## Own colors

A `color` in place of the tone's, for a category: any CSS color.

```html example
<ui-stack>
  <ui-meter label="Website relaunch" value="36" value-text="36%" color="light-dark(#257de0, #338ced)"></ui-meter>
  <ui-meter label="Trade fair" value="13" value-text="13%" color="light-dark(#f47230, #e76624)"></ui-meter>
  <ui-meter label="Mobile app" value="39" value-text="39%" color="light-dark(#00b894, #00a888)"></ui-meter>
</ui-stack>
```

```tsx example
import { Meter, Stack } from 'picoui/react';

<Stack>
  <Meter label="Website relaunch" value={36} valueText="36%" color="light-dark(#257de0, #338ced)" />
  <Meter label="Trade fair" value={13} valueText="13%" color="light-dark(#f47230, #e76624)" />
  <Meter label="Mobile app" value={39} valueText="39%" color="light-dark(#00b894, #00a888)" />
</Stack>;
```

```vue example
<script setup lang="ts">
import { Meter, Stack } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Meter label="Website relaunch" :value="36" value-text="36%" color="light-dark(#257de0, #338ced)" />
    <Meter label="Trade fair" :value="13" value-text="13%" color="light-dark(#f47230, #e76624)" />
    <Meter label="Mobile app" :value="39" value-text="39%" color="light-dark(#00b894, #00a888)" />
  </Stack>
</template>
```

## Only the bar

Without a label and a text only the bar shows, e.g. in a table's cell with the number beside it. It needs an `aria-label`
then.

```html example
<ui-stack>
  <ui-meter aria-label="Hours of the website relaunch" value="118" max="160"></ui-meter>
</ui-stack>
```

```tsx example
import { Meter, Stack } from 'picoui/react';

<Stack>
  <Meter aria-label="Hours of the website relaunch" value={118} max={160} />
</Stack>;
```

```vue example
<script setup lang="ts">
import { Meter, Stack } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Meter aria-label="Hours of the website relaunch" :value="118" :max="160" />
  </Stack>
</template>
```
