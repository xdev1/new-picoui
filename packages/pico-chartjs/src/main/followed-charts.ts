import type { Chart } from 'chart.js';
import { defaults } from 'chart.js';

import type { Theme } from 'picoui/themes';
import { observeTheme, resolveColor } from 'picoui/themes';

export { colorOf, followTheme, themeOf, unfollowTheme };

type FollowedChart = {
  /** `undefined`: the canvas is in the document, but not shown at its place yet. */
  theme: Theme | undefined;
  end: () => void;
  /** The real colors asked for since the theme changed last. */
  readonly colors: Map<string, string>;
};

// The font of Chart.js' defaults, which it reads itself, so no function can be in its place: Chart.js' own at first, then
// the one set here last. Another one is the app's (`Chart.defaults.font.family = …`) and stays.
const font = { family: '\'Helvetica Neue\', \'Helvetica\', \'Arial\', sans-serif', size: 12 };

const followed = new WeakMap<Chart, FollowedChart>();

/** The theme of a chart that follows one, with real values. */
function themeOf(chart: Chart): Theme | undefined {
  return followed.get(chart)?.theme;
}

/** The real color of a CSS color at a chart's place. */
function colorOf(chart: Chart, color: string): string {
  const state = followed.get(chart);
  const colors = state?.theme === undefined ? undefined : state.colors;
  const known = colors?.get(color);

  if (known !== undefined) {
    return known;
  }

  const real = resolveColor(chart.canvas, color);

  colors?.set(color, real);

  return real;
}

/** The chart takes the theme of its place, and is drawn again when that changes. Nothing while its canvas has none. */
function followTheme(chart: Chart): void {
  if (followed.has(chart) || !chart.canvas?.isConnected) {
    return;
  }

  const state: FollowedChart = { theme: undefined, end: () => {}, colors: new Map() };
  // The first theme is told while the chart is made, which draws it anyway.
  let isFollowing = false;

  followed.set(chart, state);

  state.end = observeTheme(chart.canvas, (theme) => {
    state.theme = theme;
    state.colors.clear();
    setFont(theme);

    if (isFollowing) {
      chart.update('none');
    }
  });

  isFollowing = true;
}

function unfollowTheme(chart: Chart): void {
  followed.get(chart)?.end();
  followed.delete(chart);
}

function setFont({ fontFamily, smallFontSize }: Theme): void {
  if (defaults.font.family === font.family) {
    font.family = fontFamily;
    defaults.font.family = fontFamily;
  }

  if (defaults.font.size === font.size) {
    font.size = Number.parseFloat(smallFontSize);
    defaults.font.size = font.size;
  }
}
