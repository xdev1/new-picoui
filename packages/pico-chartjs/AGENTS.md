# pico-chartjs

The charts of Chart.js in picoui's theme: one Chart.js plugin, `picouiTheme`. The charts, their options and their
components (`react-chartjs-2`, `vue-chartjs`) are Chart.js' own.

How code, styles, texts and docs are written: picoui's `CONVENTIONS.md` (`packages/picoui`).

## Decisions

- A package of its own, as picoui has no dependency. `chart.js` and `picoui` are peer dependencies.
- No chart component, no hook and no composable: the plugin is registered once and works the same for plain JavaScript,
  React and Vue.
  ```ts
  Chart.register(picouiTheme);
  ```
- The exports: `picouiTheme` and `cssColor(color)`, an option's function for a color as CSS has it (`light-dark(…)`,
  `var(…)`), which a canvas cannot read.
- What the app sets wins: a chart's options come before Chart.js' defaults, and the plugin changes only defaults that
  still have Chart.js' own value. `plugins: { picoui: false }` leaves a chart as Chart.js draws it (but the font).
- The theme is picoui's, with real values (`observeTheme()` and `resolveColor()` of `picoui/themes`): that of the
  nearest `<ui-app-root>` around the canvas in the document (also in React and Vue: in a portal the one it lies in),
  else the default one. A change of it or of the color scheme draws the chart again, without an animation.
- The series' colors are a fixed list (`series-colors.ts`), no theme keys: neighbors differ for color-blind people too,
  in both color schemes. In a pie, a doughnut and a polar area chart a color per part. After the last they start again.
- From the theme: the texts `mutedTextColor`, the lines `dividerColor`, the font `fontFamily` in `smallFontSize`, the
  gap in a pie `backgroundColor`, the tooltip picoui's (the text and the background colors swapped).

## How it works

- The defaults are functions (`picoui-theme.ts`: `setDefaults`): Chart.js calls them per chart, so charts of different
  themes share a page.
  - Set when the plugin is registered (Chart.js copies the scales' defaults into each chart before a plugin runs) and
    again with each chart (elements and scales registered later). So the order of registering does not matter.
  - The scales: in `scale` and in each type of scale, which has a copy from when it was registered.
- The font is no function: Chart.js reads `defaults.font` itself, and a function there makes its layout `NaN`, so
  nothing is drawn. It is a real value, one for the page: that of the chart made or changed last.
- A canvas that is not in the document, or not shown at its place yet (its slot comes later), gets its theme as soon as
  it is.

## Layout

- `src/main/`: `picoui-theme.ts` (the plugin, the options it sets, `cssColor`), `followed-charts.ts` (the theme of each
  chart, the font), `series-colors.ts`, `index.ts`.
- `src/test/`: in Chromium only (a canvas, computed styles): `picoui-theme.browser.test.ts`, and
  `registered-first.browser.test.ts` (the plugin before everything else; a page of its own, as Chart.js' defaults are one
  per page). They look at the drawn pixels too: right colors in the options do not mean that something is drawn.
- `npm run build` needs the built picoui (its type declarations), so the root's builds that first.
- `explorer-pages.ts`: this package's page "Charts" for picoui's explorer, which finds it by that file and does not know
  the package otherwise (see picoui's `AGENTS.md`, "Explorer"). Its Markdown is `src/explorer/charts/`; `npm run examples`
  of picoui makes it into `.generated/examples/` here, so `npm run typecheck` runs that first.
  - `react-chartjs-2`, `vue-chartjs`, React and Vue are dev dependencies for its examples only.
  - picoui's browser test runs every example of the page too, while this package lies beside it.
