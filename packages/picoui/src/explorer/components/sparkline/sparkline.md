# Sparkline

A small line chart without axes: how a number went, beside that number. Only a display.

## Values

The `values` are numbers from the oldest to the newest. The lowest is at the bottom, the highest at the top. The `label`
says in words what the line shows, for screen readers.

```html example
<ui-stack>
  <ui-text>Notes per day <ui-sparkline values="3 5 4 8 6 9 7 11" label="Notes per day, rising"></ui-sparkline></ui-text>
  <ui-text>Open tickets <ui-sparkline values="12 11 11 9 8 8 5 4" label="Open tickets, falling"></ui-sparkline></ui-text>
  <ui-text>Visitors <ui-sparkline values="6 6 6 6 6 6" label="Visitors, level"></ui-sparkline></ui-text>
</ui-stack>
```

```tsx example
import { Sparkline, Stack, Text } from 'picoui/react';

<Stack>
  <Text>
    Notes per day <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} label="Notes per day, rising" />
  </Text>
  <Text>
    Open tickets <Sparkline values={[12, 11, 11, 9, 8, 8, 5, 4]} label="Open tickets, falling" />
  </Text>
  <Text>
    Visitors <Sparkline values={[6, 6, 6, 6, 6, 6]} label="Visitors, level" />
  </Text>
</Stack>;
```

```vue example
<script setup lang="ts">
import { Sparkline, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Text>Notes per day <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" label="Notes per day, rising" /></Text>
    <Text>Open tickets <Sparkline :values="[12, 11, 11, 9, 8, 8, 5, 4]" label="Open tickets, falling" /></Text>
    <Text>Visitors <Sparkline :values="[6, 6, 6, 6, 6, 6]" label="Visitors, level" /></Text>
  </Stack>
</template>
```

## Appearance

The `appearance`: only the `line` (the default), `filled` with the area below it, or with a `gradient` that fades out.

```html example
<ui-stack>
  <ui-text>Line <ui-sparkline values="3 5 4 8 6 9 7 11" appearance="line"></ui-sparkline></ui-text>
  <ui-text>Filled <ui-sparkline values="3 5 4 8 6 9 7 11" appearance="filled"></ui-sparkline></ui-text>
  <ui-text>Gradient <ui-sparkline values="3 5 4 8 6 9 7 11" appearance="gradient"></ui-sparkline></ui-text>
</ui-stack>
```

```tsx example
import { Sparkline, Stack, Text } from 'picoui/react';

<Stack>
  <Text>
    Line <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} appearance="line" />
  </Text>
  <Text>
    Filled <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} appearance="filled" />
  </Text>
  <Text>
    Gradient <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} appearance="gradient" />
  </Text>
</Stack>;
```

```vue example
<script setup lang="ts">
import { Sparkline, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Text>Line <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" appearance="line" /></Text>
    <Text>Filled <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" appearance="filled" /></Text>
    <Text>Gradient <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" appearance="gradient" /></Text>
  </Stack>
</template>
```

## Curve

The `curve`: `linear` (the default), `smooth` or in a `step` per value. A smooth line never goes above or below its values.

```html example
<ui-stack>
  <ui-text>Linear <ui-sparkline values="3 5 4 8 6 9 7 11" curve="linear"></ui-sparkline></ui-text>
  <ui-text>Smooth <ui-sparkline values="3 5 4 8 6 9 7 11" curve="smooth"></ui-sparkline></ui-text>
  <ui-text>Step <ui-sparkline values="3 5 4 8 6 9 7 11" curve="step"></ui-sparkline></ui-text>
</ui-stack>
```

```tsx example
import { Sparkline, Stack, Text } from 'picoui/react';

<Stack>
  <Text>
    Linear <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} curve="linear" />
  </Text>
  <Text>
    Smooth <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} curve="smooth" />
  </Text>
  <Text>
    Step <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} curve="step" />
  </Text>
</Stack>;
```

```vue example
<script setup lang="ts">
import { Sparkline, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Text>Linear <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" curve="linear" /></Text>
    <Text>Smooth <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" curve="smooth" /></Text>
    <Text>Step <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" curve="step" /></Text>
  </Stack>
</template>
```

## Tones

The `tone` is the color: `info` (the default), `neutral`, `success`, `warning` or `danger`. The app chooses it: a line that
rises is good for a revenue and bad for errors.

```html example
<ui-stack>
  <ui-text>Sessions <ui-sparkline values="3 5 4 8 6 9 7 11" appearance="gradient"></ui-sparkline></ui-text>
  <ui-text>Archive <ui-sparkline values="5 5 4 5 4 4 3 4" appearance="gradient" tone="neutral"></ui-sparkline></ui-text>
  <ui-text>Revenue <ui-sparkline values="3 5 4 8 6 9 7 11" appearance="gradient" tone="success"></ui-sparkline></ui-text>
  <ui-text>Response time <ui-sparkline values="4 4 5 4 6 7 6 8" appearance="gradient" tone="warning"></ui-sparkline></ui-text>
  <ui-text>Errors <ui-sparkline values="1 1 2 1 4 6 9 12" appearance="gradient" tone="danger"></ui-sparkline></ui-text>
</ui-stack>
```

```tsx example
import { Sparkline, Stack, Text } from 'picoui/react';

<Stack>
  <Text>
    Sessions <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} appearance="gradient" />
  </Text>
  <Text>
    Archive <Sparkline values={[5, 5, 4, 5, 4, 4, 3, 4]} appearance="gradient" tone="neutral" />
  </Text>
  <Text>
    Revenue <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} appearance="gradient" tone="success" />
  </Text>
  <Text>
    Response time <Sparkline values={[4, 4, 5, 4, 6, 7, 6, 8]} appearance="gradient" tone="warning" />
  </Text>
  <Text>
    Errors <Sparkline values={[1, 1, 2, 1, 4, 6, 9, 12]} appearance="gradient" tone="danger" />
  </Text>
</Stack>;
```

```vue example
<script setup lang="ts">
import { Sparkline, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Text>Sessions <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" appearance="gradient" /></Text>
    <Text>Archive <Sparkline :values="[5, 5, 4, 5, 4, 4, 3, 4]" appearance="gradient" tone="neutral" /></Text>
    <Text>Revenue <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" appearance="gradient" tone="success" /></Text>
    <Text>Response time <Sparkline :values="[4, 4, 5, 4, 6, 7, 6, 8]" appearance="gradient" tone="warning" /></Text>
    <Text>Errors <Sparkline :values="[1, 1, 2, 1, 4, 6, 9, 12]" appearance="gradient" tone="danger" /></Text>
  </Stack>
</template>
```

## Size

By default it is as high as a line of the text around it. The app's CSS gives it another size; the line keeps its width.

```html example
<ui-stack>
  <ui-text>In a text <ui-sparkline values="3 5 4 8 6 9 7 11"></ui-sparkline></ui-text>
  <ui-text>Larger <ui-sparkline values="3 5 4 8 6 9 7 11" class="app-sparkline-large" appearance="gradient" curve="smooth"></ui-sparkline></ui-text>
</ui-stack>
```

```tsx example
import { Sparkline, Stack, Text } from 'picoui/react';

<Stack>
  <Text>
    In a text <Sparkline values={[3, 5, 4, 8, 6, 9, 7, 11]} />
  </Text>
  <Text>
    Larger{' '}
    <Sparkline
      values={[3, 5, 4, 8, 6, 9, 7, 11]}
      className="app-sparkline-large"
      appearance="gradient"
      curve="smooth"
    />
  </Text>
</Stack>;
```

```vue example
<script setup lang="ts">
import { Sparkline, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Text>In a text <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" /></Text>
    <Text>Larger <Sparkline :values="[3, 5, 4, 8, 6, 9, 7, 11]" class="app-sparkline-large" appearance="gradient" curve="smooth" /></Text>
  </Stack>
</template>
```
