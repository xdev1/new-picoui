import type { ChartConfiguration } from 'chart.js';
import { Chart, registerables } from 'chart.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import 'picoui/app-root';
import { createTheme } from 'picoui/themes';

import { cssColor, picouiTheme } from '../main/index.js';

const charts: Chart[] = [];

// A sized place in the page; its first canvas.
const place = (html = '<canvas></canvas>') => {
  document.body.innerHTML = `<div style="color-scheme: light; width: 400px; height: 300px">${html}</div>`;

  return document.querySelector('canvas')!;
};

const labels = ['Mon', 'Tue', 'Wed'];

const makeChart = (canvas: HTMLCanvasElement, config: Partial<ChartConfiguration> = {}) => {
  const chart = new Chart(canvas, {
    type: 'bar',
    data: { labels, datasets: [{ label: 'A', data: [1, 2, 3] }, { label: 'B', data: [3, 2, 1] }] },
    ...config,
    options: { animation: false, ...config.options },
  } as ChartConfiguration);

  charts.push(chart);

  return chart;
};

// The options an element was drawn with.
const drawn = (chart: Chart, dataset = 0, index = 0) =>
  chart.getDatasetMeta(dataset).data[index]!.options as { backgroundColor: string; borderColor: string };

const gridColor = (chart: Chart) =>
  (chart.scales['y'] as unknown as { _gridLineItems: { color: string }[] })._gridLineItems[0]!.color;

const labelColor = (chart: Chart) =>
  (chart.scales['x'] as unknown as { _labelItems: { options: { color: string } }[] })._labelItems[0]!.options.color;

// How many pixels of a chart are drawn.
const inkOf = ({ canvas }: Chart) => {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);

  return data.filter((value, index) => index % 4 === 3 && value > 0).length;
};

const setScheme = (scheme: string) => {
  (document.body.firstElementChild as HTMLElement).style.colorScheme = scheme;
};

beforeAll(() => {
  Chart.register(...registerables);
  Chart.register(picouiTheme);
});

afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
  document.body.innerHTML = '';
});

describe('picouiTheme', () => {
  it.each(['bar', 'line', 'pie', 'doughnut', 'polarArea', 'radar', 'scatter', 'bubble'] as const)(
    'draws every type of chart, animated, also after a change of the theme: %s',
    async (type) => {
      const data = type === 'scatter' || type === 'bubble' ? [{ x: 1, y: 2, r: 9 }, { x: 2, y: 1, r: 9 }] : [1, 2, 3];

      const chart = makeChart(place(), {
        type,
        data: { labels, datasets: [{ label: 'A', data }] },
        options: { animation: { duration: 50 } },
      } as Partial<ChartConfiguration>);

      await vi.waitFor(() => expect(inkOf(chart)).toBeGreaterThan(1000));
      expect(chart.chartArea.height).toBeGreaterThan(100);

      setScheme('dark');
      await vi.waitFor(() => expect(chart.legend!.legendItems![0]!.fontColor).toBe('rgb(187, 187, 187)'));
      expect(inkOf(chart)).toBeGreaterThan(1000);
    },
  );

  it('draws a chart in the theme: the texts, the lines, a color per series, the font, the tooltip', () => {
    const chart = makeChart(place());
    const tooltip = chart.options.plugins!.tooltip!;

    expect(labelColor(chart)).toBe('rgb(102, 102, 102)');
    expect(gridColor(chart)).toBe('rgb(222, 226, 230)');
    expect(drawn(chart, 0).backgroundColor).toBe('rgb(37, 125, 224)');
    expect(drawn(chart, 1).backgroundColor).toBe('rgb(244, 114, 48)');
    expect(chart.options.font!.family).toContain('Inter');
    expect(chart.options.font!.size).toBe(12);
    expect(tooltip.backgroundColor).toBe('rgb(0, 0, 0)');
    expect(tooltip.titleColor).toBe('rgb(255, 255, 255)');
    expect(chart.legend!.legendItems!.map(({ fillStyle }) => fillStyle)).toEqual([
      'rgb(37, 125, 224)',
      'rgb(244, 114, 48)',
    ]);
  });

  it('draws it again in another color scheme', async () => {
    const chart = makeChart(place());

    setScheme('dark');
    await vi.waitFor(() => expect(labelColor(chart)).toBe('rgb(187, 187, 187)'));
    expect(gridColor(chart)).toBe('rgb(66, 66, 66)');
    expect(drawn(chart).backgroundColor).toBe('rgb(51, 140, 237)');
  });

  it('has the theme of its provider, also a new one', async () => {
    const chart = makeChart(
      place(
        '<ui-app-root><div style="height: 140px"><canvas></canvas></div></ui-app-root><div><canvas></canvas></div>',
      ),
    );
    const outside = makeChart(document.querySelectorAll('canvas')[1]!);

    document.querySelector('ui-app-root')!.theme = createTheme({ mutedTextColor: 'red' });
    await vi.waitFor(() => expect(labelColor(chart)).toBe('rgb(255, 0, 0)'));
    expect(labelColor(outside)).not.toBe('rgb(255, 0, 0)');
  });

  it('leaves what the app sets', async () => {
    const chart = makeChart(place(), {
      data: { labels, datasets: [{ data: [1, 2, 3], backgroundColor: 'red' }, { data: [1, 2, 3] }] },
      options: { color: 'green', scales: { x: { ticks: { color: 'blue' } }, y: { grid: { color: 'teal' } } } },
    });

    setScheme('dark');
    await vi.waitFor(() => expect(drawn(chart, 1).backgroundColor).toBe('rgb(231, 102, 36)'));
    expect(chart.options.color).toBe('green');
    expect(labelColor(chart)).toBe('blue');
    expect(gridColor(chart)).toBe('teal');
    expect(drawn(chart).backgroundColor).toBe('red');
    expect(chart.config.data.datasets[1]).not.toHaveProperty('backgroundColor');
  });

  it('gives each part of a pie a color, with gaps in the background\'s', () => {
    const chart = makeChart(place(), { type: 'doughnut', data: { labels, datasets: [{ data: [1, 2, 3] }] } });

    expect([0, 1, 2].map((index) => drawn(chart, 0, index).backgroundColor)).toEqual([
      'rgb(37, 125, 224)',
      'rgb(244, 114, 48)',
      'rgb(0, 184, 148)',
    ]);
    expect(drawn(chart).borderColor).toBe('rgb(255, 255, 255)');
  });

  it('fills the area of a line with a tint of its color', () => {
    const chart = makeChart(place(), { type: 'line', data: { labels, datasets: [{ data: [1, 2, 3], fill: true }] } });
    const line = chart.getDatasetMeta(0).dataset!.options as { backgroundColor: string; borderColor: string };

    expect(line.borderColor).toBe('rgb(37, 125, 224)');
    expect(line.backgroundColor).toBe('rgba(37, 125, 224, 0.2)');
    expect(drawn(chart).backgroundColor).toBe('rgb(37, 125, 224)');
  });

  it('leaves a chart that switches it off as Chart.js draws it', () => {
    const chart = makeChart(place(), { options: { plugins: { picoui: false } } });

    expect(labelColor(chart)).toBe('#666');
    expect(gridColor(chart)).toBe('rgba(0,0,0,0.1)');
    expect(drawn(chart).backgroundColor).toBe('rgba(0,0,0,0.1)');
  });

  it('leaves the app\'s own defaults', () => {
    const { color, font } = Chart.defaults;
    const family = font.family;

    Chart.defaults.color = 'purple';
    font.family = 'serif';

    try {
      const chart = makeChart(place());

      expect(chart.options.color).toBe('purple');
      expect(chart.options.font!.family).toBe('serif');
    } finally {
      Chart.defaults.color = color;
      font.family = family;
    }
  });

  it('takes the theme of a canvas that comes into the document later', async () => {
    const canvas = document.createElement('canvas');
    const chart = makeChart(canvas);

    place('');
    document.body.firstElementChild!.append(canvas);
    await vi.waitFor(() => expect(labelColor(chart)).toBe('rgb(102, 102, 102)'));
    expect(gridColor(chart)).toBe('rgb(222, 226, 230)');
  });

  it('draws a chart whose canvas has no slot yet in the theme once it has one', async () => {
    const canvas = place();
    const shadow = canvas.parentElement!.attachShadow({ mode: 'open' });
    const chart = makeChart(canvas);

    shadow.innerHTML = '<slot></slot>';
    await vi.waitFor(() => expect(inkOf(chart)).toBeGreaterThan(1000));
    await vi.waitFor(() => expect(labelColor(chart)).toBe('rgb(102, 102, 102)'));
    expect(chart.options.font!.size).toBe(12);
  });

  it('ends with the chart', async () => {
    const chart = makeChart(place());
    const update = vi.spyOn(chart, 'update');

    charts.splice(0);
    chart.destroy();
    setScheme('dark');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(update).not.toHaveBeenCalled();
  });
});

describe('cssColor()', () => {
  it('gives an option the real color, in each color scheme', async () => {
    const chart = makeChart(place(), {
      data: { labels, datasets: [{ data: [1, 2, 3], backgroundColor: cssColor('light-dark(navy, skyblue)') }] },
    });

    expect(drawn(chart).backgroundColor).toBe('rgb(0, 0, 128)');
    setScheme('dark');
    await vi.waitFor(() => expect(drawn(chart).backgroundColor).toBe('rgb(135, 206, 235)'));
  });
});
