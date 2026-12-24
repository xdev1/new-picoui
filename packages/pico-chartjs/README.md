# pico-chartjs

The charts of [Chart.js](https://www.chartjs.org) in the theme of pico:ui: its font, its colors for the texts, the lines
and the tooltip, and a color per series, told apart by color-blind people too.

```sh
npm install pico-chartjs picoui chart.js
```

One plugin, registered once at the start of the app. Everything else is Chart.js.

```ts
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';

import { picouiTheme } from 'pico-chartjs';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, picouiTheme);
```

The same in React and Vue, with the components of `react-chartjs-2` and `vue-chartjs`:

```tsx
<Bar data={{ labels: ['Jan', 'Feb'], datasets: [{ label: 'Online', data: [42, 48] }] }} />;
```

- A chart has the theme of its place: the nearest `<ui-app-root>` (`AppRoot`), else the default theme. Another theme or
  color scheme draws it again.
- What the app sets itself wins.
- `cssColor()` takes a color as CSS has it: `backgroundColor: cssColor('light-dark(navy, skyblue)')`.
- `plugins: { picoui: false }` in a chart's options leaves it as Chart.js draws it.
- The font is one for the page, as in Chart.js.

## License

MIT.
