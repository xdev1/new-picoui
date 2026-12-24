import { Chart, registerables } from 'chart.js';
import { expect, it } from 'vitest';

import { picouiTheme } from '../main/index.js';

// A file of its own: what is registered is the page's.
it('gives the theme also to what is registered after the plugin', () => {
  Chart.register(picouiTheme);
  Chart.register(...registerables);
  document.body.innerHTML = '<div style="color-scheme: light; width: 400px; height: 300px"><canvas></canvas></div>';

  const chart = new Chart(document.querySelector('canvas')!, {
    type: 'bar',
    data: { labels: ['Mon'], datasets: [{ data: [1] }] },
    options: { animation: false },
  });

  const items = (chart.scales['x'] as unknown as { _labelItems: { options: { color: string } }[] })._labelItems;

  expect(items[0]!.options.color).toBe('rgb(102, 102, 102)');
  expect(chart.options.plugins!.tooltip!.backgroundColor).toBe('rgb(0, 0, 0)');
  expect(chart.chartArea.height).toBeGreaterThan(100);
  chart.destroy();
});
