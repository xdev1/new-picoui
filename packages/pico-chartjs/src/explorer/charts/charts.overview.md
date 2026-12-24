# Charts

Bars, lines, pies and more, drawn by [Chart.js](https://www.chartjs.org) in the theme. A small package of its own,
`pico-chartjs`: picoui itself has no dependency.

## Live demo

```html live
<div class="app-chart">
  <canvas role="img" aria-label="Sales per month, online and in the shop"></canvas>
</div>
```

```ts live
import Chart from 'chart.js/auto';

import { picouiTheme } from 'pico-chartjs';

Chart.register(picouiTheme);

new Chart(document.querySelector('canvas')!, {
  type: 'bar',
  data: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      { label: 'Online', data: [42, 48, 61, 58, 66, 72] },
      { label: 'Shop', data: [35, 31, 38, 44, 40, 47] },
      { label: 'Partners', data: [12, 15, 14, 19, 23, 21] },
    ],
  },
  options: { maintainAspectRatio: false },
});
```

## When to use

- Numbers whose course or proportions matter more than the exact values.

When not:

- One value of a limit or a target: the [meter](#meter).
- Exact values to look up: the [data table](#data-table).

## Installing

```sh
npm install pico-chartjs chart.js
```

```ts
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';

import { picouiTheme } from 'pico-chartjs';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, picouiTheme);
```

Once, at the start of the app. Only what is registered of Chart.js is in the bundle; `chart.js/auto`, as in the examples,
has all of it. In React and Vue the charts are the components of `react-chartjs-2` and `vue-chartjs`.

## Features

- **The theme**: the font, the texts, the lines and the tooltip. See [Bars](#charts/bars).
- **A color per series**, told apart by color-blind people too. See [Lines](#charts/lines) and [Pie](#charts/pie).
- **Own colors**: what the app sets wins, also a color as CSS has it. See [Own colors](#charts/own-colors).
- **Changes in place**: another theme or color scheme draws the charts again.

## Good to know

- After seven series the colors start again: a chart with more is hard to read anyway.
- A canvas says nothing to a screen reader: give the chart a name with what matters in it (`aria-label`).
- `plugins: { picoui: false }` in a chart's options leaves it as Chart.js draws it.
- For another library, `observeTheme()` of `picoui/themes` gives the theme with real colors, now and after each change.
