# Charts

The charts of [Chart.js](https://www.chartjs.org) in the theme, with the package `pico-chartjs`: one plugin, registered
once at the start of the app. Everything else is Chart.js.

## Bars

`Chart.register(picouiTheme)` is all there is to do: the font, the texts, the lines, the tooltip and a color per series
come from the theme.

```html example
<div class="app-chart">
  <canvas role="img" aria-label="Sales per month, online and in the shop"></canvas>
</div>
```

```ts example
import Chart from 'chart.js/auto';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr'],
  datasets: [
    {
      label: 'Online',
      data: [42, 48, 61, 58],
    },
    {
      label: 'Shop',
      data: [35, 31, 38, 44],
    },
  ],
};

const options = { maintainAspectRatio: false };

new Chart(document.querySelector('canvas')!, { type: 'bar', data, options });
```

```tsx example
import Chart from 'chart.js/auto';
import { Bar } from 'react-chartjs-2';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr'],
  datasets: [
    {
      label: 'Online',
      data: [42, 48, 61, 58],
    },
    {
      label: 'Shop',
      data: [35, 31, 38, 44],
    },
  ],
};

const options = { maintainAspectRatio: false };

function Example() {
  return (
    <div className="app-chart">
      <Bar data={data} options={options} aria-label="Sales per month, online and in the shop" />
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import Chart from 'chart.js/auto';
import { Bar } from 'vue-chartjs';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr'],
  datasets: [
    {
      label: 'Online',
      data: [42, 48, 61, 58],
    },
    {
      label: 'Shop',
      data: [35, 31, 38, 44],
    },
  ],
};

const options = { maintainAspectRatio: false };
</script>

<template>
  <div class="app-chart">
    <Bar :data="data" :options="options" aria-label="Sales per month, online and in the shop" />
  </div>
</template>
```

## Lines

With `fill`, the area below a line is a tint of its color.

```html example
<div class="app-chart">
  <canvas role="img" aria-label="Sales per month, online and in the shop"></canvas>
</div>
```

```ts example
import Chart from 'chart.js/auto';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr'],
  datasets: [
    {
      label: 'Online',
      data: [42, 48, 61, 58],
      fill: true,
    },
    {
      label: 'Shop',
      data: [35, 31, 38, 44],
    },
  ],
};

const options = { maintainAspectRatio: false };

new Chart(document.querySelector('canvas')!, { type: 'line', data, options });
```

```tsx example
import Chart from 'chart.js/auto';
import { Line } from 'react-chartjs-2';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr'],
  datasets: [
    {
      label: 'Online',
      data: [42, 48, 61, 58],
      fill: true,
    },
    {
      label: 'Shop',
      data: [35, 31, 38, 44],
    },
  ],
};

const options = { maintainAspectRatio: false };

function Example() {
  return (
    <div className="app-chart">
      <Line data={data} options={options} aria-label="Sales per month, online and in the shop" />
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import Chart from 'chart.js/auto';
import { Line } from 'vue-chartjs';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr'],
  datasets: [
    {
      label: 'Online',
      data: [42, 48, 61, 58],
      fill: true,
    },
    {
      label: 'Shop',
      data: [35, 31, 38, 44],
    },
  ],
};

const options = { maintainAspectRatio: false };
</script>

<template>
  <div class="app-chart">
    <Line :data="data" :options="options" aria-label="Sales per month, online and in the shop" />
  </div>
</template>
```

## Pie

Each part has a color of its own, with a gap between the parts.

```html example
<div class="app-chart">
  <canvas role="img" aria-label="Tickets by state"></canvas>
</div>
```

```ts example
import Chart from 'chart.js/auto';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Open', 'In progress', 'Waiting', 'Done'],
  datasets: [
    {
      label: 'Tickets',
      data: [12, 7, 4, 31],
    },
  ],
};

const options = { maintainAspectRatio: false };

new Chart(document.querySelector('canvas')!, { type: 'doughnut', data, options });
```

```tsx example
import Chart from 'chart.js/auto';
import { Doughnut } from 'react-chartjs-2';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Open', 'In progress', 'Waiting', 'Done'],
  datasets: [
    {
      label: 'Tickets',
      data: [12, 7, 4, 31],
    },
  ],
};

const options = { maintainAspectRatio: false };

function Example() {
  return (
    <div className="app-chart">
      <Doughnut data={data} options={options} aria-label="Tickets by state" />
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import Chart from 'chart.js/auto';
import { Doughnut } from 'vue-chartjs';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Open', 'In progress', 'Waiting', 'Done'],
  datasets: [
    {
      label: 'Tickets',
      data: [12, 7, 4, 31],
    },
  ],
};

const options = { maintainAspectRatio: false };
</script>

<template>
  <div class="app-chart">
    <Doughnut :data="data" :options="options" aria-label="Tickets by state" />
  </div>
</template>
```

## Own colors

What the app sets wins. `cssColor()` takes a color as CSS has it, e.g. with `light-dark(…)` or `var(…)`, which a canvas cannot
read itself.

```html example
<div class="app-chart">
  <canvas role="img" aria-label="Planned and used hours"></canvas>
</div>
```

```ts example
import Chart from 'chart.js/auto';

import { cssColor, picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Website', 'Mobile app', 'Trade fair'],
  datasets: [
    {
      label: 'Planned',
      data: [160, 240, 40],
      backgroundColor: cssColor('light-dark(#c3cad3, #4a5058)'),
    },
    {
      label: 'Used',
      data: [118, 86, 37],
      backgroundColor: cssColor('var(--ui-accent-color)'),
    },
  ],
};

const options = {
  maintainAspectRatio: false,
  scales: {
    x: {
      grid: { display: false },
    },
  },
};

new Chart(document.querySelector('canvas')!, { type: 'bar', data, options });
```

```tsx example
import Chart from 'chart.js/auto';
import { Bar } from 'react-chartjs-2';

import { cssColor, picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Website', 'Mobile app', 'Trade fair'],
  datasets: [
    {
      label: 'Planned',
      data: [160, 240, 40],
      backgroundColor: cssColor('light-dark(#c3cad3, #4a5058)'),
    },
    {
      label: 'Used',
      data: [118, 86, 37],
      backgroundColor: cssColor('var(--ui-accent-color)'),
    },
  ],
};

const options = {
  maintainAspectRatio: false,
  scales: {
    x: {
      grid: { display: false },
    },
  },
};

function Example() {
  return (
    <div className="app-chart">
      <Bar data={data} options={options} aria-label="Planned and used hours" />
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import Chart from 'chart.js/auto';
import { Bar } from 'vue-chartjs';

import { cssColor, picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

const data = {
  labels: ['Website', 'Mobile app', 'Trade fair'],
  datasets: [
    {
      label: 'Planned',
      data: [160, 240, 40],
      backgroundColor: cssColor('light-dark(#c3cad3, #4a5058)'),
    },
    {
      label: 'Used',
      data: [118, 86, 37],
      backgroundColor: cssColor('var(--ui-accent-color)'),
    },
  ],
};

const options = {
  maintainAspectRatio: false,
  scales: {
    x: {
      grid: { display: false },
    },
  },
};
</script>

<template>
  <div class="app-chart">
    <Bar :data="data" :options="options" aria-label="Planned and used hours" />
  </div>
</template>
```
