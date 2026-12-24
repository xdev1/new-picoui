import type { Chart, ChartType, Plugin } from 'chart.js';
import { defaults } from 'chart.js';

import type { Theme } from 'picoui/themes';

import { colorOf, followTheme, themeOf, unfollowTheme } from './followed-charts.js';
import { seriesColors } from './series-colors.js';

export { cssColor, picouiTheme };

declare module 'chart.js' {
  // The names are Chart.js': a declaration is merged only with the same type parameter.
  interface PluginOptionsByType<TType extends ChartType> {
    /** `false`: this chart without picoui's theme. */
    picoui?: false;
  }
}

// What Chart.js gives a function that is an option: where the option is asked for.
type OptionContext = {
  readonly chart: Chart;
  readonly type: string;
  readonly datasetIndex?: number;
  readonly dataIndex?: number;
};

type DefaultValues = Record<string, unknown>;

type ThemedOption = (context: OptionContext, theme: Theme) => unknown;

// How much of its color fills the area of a line or a radar chart.
const AREA_OPACITY = '20%';

// The options the theme sets, by their path in Chart.js' defaults, each with Chart.js' own value: one that is another by
// now is the app's (`Chart.defaults.color = …`) and stays.
const themedOptions: readonly (readonly [path: string, original: unknown, themed: ThemedOption])[] = [
  ['color', '#666', (_context, theme) => theme.mutedTextColor],
  // Also the grid's lines, which have no dataset.
  ['borderColor', 'rgba(0,0,0,0.1)', (context, theme) => seriesColorOf(context) ?? theme.dividerColor],
  [
    'backgroundColor',
    'rgba(0,0,0,0.1)',
    (context, theme) =>
      (context.type === 'dataset' ? areaColorOf(context) : seriesColorOf(context))
        ?? theme.dividerColor,
  ],
  // The gap between the parts of a pie.
  ['elements.arc.borderColor', '#fff', (_context, theme) => theme.backgroundColor],
  // picoui's tooltip: the text and the background colors swapped.
  ['plugins.tooltip.backgroundColor', 'rgba(0,0,0,0.8)', (_context, theme) => theme.textColor],
  ['plugins.tooltip.titleColor', '#fff', (_context, theme) => theme.backgroundColor],
  ['plugins.tooltip.bodyColor', '#fff', (_context, theme) => theme.backgroundColor],
  ['plugins.tooltip.footerColor', '#fff', (_context, theme) => theme.backgroundColor],
];

// The same of the scales: in `scale`, and in each type of scale, which copied that when it was registered.
const themedScaleOptions: typeof themedOptions = [
  ['ticks.color', '#666', (_context, theme) => theme.mutedTextColor],
  ['title.color', '#666', (_context, theme) => theme.mutedTextColor],
  ['pointLabels.color', '#666', (_context, theme) => theme.mutedTextColor],
  ['grid.color', 'rgba(0,0,0,0.1)', (_context, theme) => theme.dividerColor],
  ['border.color', 'rgba(0,0,0,0.1)', (_context, theme) => theme.dividerColor],
  ['angleLines.color', 'rgba(0,0,0,0.1)', (_context, theme) => theme.dividerColor],
  // Behind the numbers of a radar chart, which are over its lines.
  ['ticks.backdropColor', 'rgba(255, 255, 255, 0.75)', (_context, theme) => theme.backgroundColor],
];

/**
 * The plugin that gives the charts of Chart.js the look of picoui: the font, the colors of the texts,
 * the lines and the tooltip, and a color per series. Registered once, for every chart of the page:
 * `Chart.register(picouiTheme)`.
 *
 * Each chart has the theme of its place (its nearest `<ui-app-root>`, else the default theme; the
 * color scheme there), and follows its changes. What the app sets itself wins. Only the font is one
 * for the page, that of the chart made or changed last: Chart.js has it nowhere else.
 *
 * `options: { plugins: { picoui: false } }` leaves a chart as Chart.js draws it.
 */
const picouiTheme: Plugin & { afterRegister: () => void } = {
  id: 'picoui',
  // Before the first chart: Chart.js copies the scales' defaults into each chart it makes.
  afterRegister: setDefaults,
  // Again with each chart: an element or the tooltip may have been registered later.
  install: setDefaults,
  start: followTheme,
  // A chart whose canvas came into the document only now.
  beforeUpdate: followTheme,
  stop: unfollowTheme,
};

/**
 * A color of the app's as CSS has it, for an option of a chart: `backgroundColor: cssColor('light-dark(navy, skyblue)')`,
 * `cssColor('var(--brand)')`. A canvas cannot read these; the option gets the real color at the
 * chart's place, a new one when the theme or the color scheme changes.
 */
function cssColor(color: string): (context: { chart: Chart }) => string {
  return ({ chart }) => colorOf(chart, color);
}

// Puts a function in the place of each default: called per chart, it knows the chart's theme. Every option of the app
// comes before the defaults, so nothing of it is touched.
function setDefaults(): void {
  setOptions('', themedOptions);
  ['scale', ...Object.keys(defaults.scales).map((type) => `scales.${type}`)].forEach((scope) =>
    setOptions(`${scope}.`, themedScaleOptions)
  );
}

function setOptions(scope: string, options: typeof themedOptions): void {
  for (const [path, original, themed] of options) {
    const keys = `${scope}${path}`.split('.');
    const name = keys.pop()!;
    // `undefined`: of an element, a scale or the tooltip that the app did not register, or not one of this scale.
    const parent = keys.reduce<unknown>((value, key) => (value as DefaultValues | undefined)?.[key], defaults) as
      | DefaultValues
      | undefined;

    if (parent !== undefined && parent[name] === original) {
      parent[name] = (context: OptionContext) => {
        const theme = themeOf(context.chart);

        return theme === undefined ? original : themed(context, theme);
      };
    }
  }
}

// The color of a dataset, or of a part of a chart whose parts are the series (a pie); `undefined` for what is neither.
function seriesColorOf({ chart, datasetIndex, dataIndex }: OptionContext): string | undefined {
  const index = isByPart(chart, datasetIndex) ? dataIndex : datasetIndex;

  return index === undefined ? undefined : colorOf(chart, seriesColors[index % seriesColors.length]!);
}

function areaColorOf(context: OptionContext): string | undefined {
  const color = seriesColorOf(context);

  return color === undefined
    ? undefined
    : colorOf(context.chart, `color-mix(in srgb, ${color} ${AREA_OPACITY}, transparent)`);
}

function isByPart(chart: Chart, datasetIndex: number | undefined): boolean {
  const type = datasetIndex === undefined ? undefined : chart.getDatasetMeta(datasetIndex).type;

  return type === 'pie' || type === 'doughnut' || type === 'polarArea';
}
