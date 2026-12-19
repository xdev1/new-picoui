import { describe, expect, it } from 'vitest';

import type { Statistics } from '../../../scripts/statistics.js';
import { statisticsHtml } from '../../explorer/home/statistics.js';

const line = (name: string, source: number) => ({ name, files: 2, source, comment: 1, total: source + 3 });

const statistics: Statistics = {
  fingerprint: 'abc',
  date: '2026-12-19',
  version: '1.2.3',
  project: [line('Library', 3000), line('Tests', 1500), line('All', 4500)],
  library: [line('Components', 2000), line('All', 3000)],
  components: [line('badge', 100), line('data-table', 1200)],
  api: {
    elements: 41,
    formAssociated: 14,
    properties: 300,
    events: 40,
    slots: 50,
    parts: 60,
    reactComponents: 39,
    vueComponents: 38,
  },
  hooks: { react: 4, vue: 1 },
  tests: [
    { name: 'jsdom and Node', files: 10, tests: 1000, passed: 1000 },
    { name: 'Chromium', files: 5, tests: 400, passed: 400 },
  ],
  sizes: [{ name: 'picoui/button', bytes: 32768, gzip: 11264 }],
  explorer: { pages: 30, examples: 200, agentNotes: 36 },
  texts: { keys: 250, languages: 2 },
  runtimeDependencies: 0,
  optionalPeerDependencies: ['react', 'react-dom', 'vue'],
  developmentDependencies: [
    { name: 'typescript', declared: '7.1.1-rc', installed: '7.1.1-rc', usedFor: 'Checks the types' },
    { name: 'vite', declared: '^8.4.0', installed: '8.4.1', usedFor: 'Builds the library' },
  ],
};

function page(data: Statistics): HTMLElement {
  const element = document.createElement('div');

  element.innerHTML = statisticsHtml(data);

  return element;
}

const texts = (element: Element, selector: string) =>
  [...element.querySelectorAll(selector)].map((each) => each.textContent!.replace(/\s+/g, ' ').trim());

describe('the statistics module', () => {
  it('shows the main numbers as tiles', () => {
    expect(texts(page(statistics), '.ui-explorer__stat')).toEqual([
      '41 Custom elements 14 form-associated',
      '39 React components 4 hooks',
      '38 Vue components 1 composable',
      '3,000 Lines of library code in 2 files',
      '1,400 Tests all passed, 1,500 lines of code',
      '0 Runtime dependencies optional peers: react, react-dom, vue',
      '200 Examples on 30 pages, in three stacks',
      '250 Texts in 2 languages',
    ]);
  });

  it('says when and from which version they were measured', () => {
    expect(page(statistics).querySelector('p')!.textContent).toMatch(/pico:ui 1\.2\.3 .* measured on\s+Dec 19, 2026/);
  });

  it('says how many tests failed', () => {
    const failing = { ...statistics, tests: [{ name: 'Chromium', files: 5, tests: 400, passed: 397 }] };

    expect(texts(page(failing), '.ui-explorer__stat')[4]).toBe('400 Tests 3 failed, 1,500 lines of code');
  });

  it('lists the components by their size, each with a bar of its share', () => {
    const table = page(statistics).querySelectorAll('table')[2]!;

    expect(texts(table, 'tbody td:first-child')).toEqual(['data-table', 'badge']);
    expect([...table.querySelectorAll<HTMLElement>('.ui-explorer__stat-bar')].map((bar) => bar.style.inlineSize))
      .toEqual(['100%', '8%']);
  });

  it('gives a sum row no bar', () => {
    const rows = page(statistics).querySelector('table')!.querySelectorAll('tbody tr');

    expect(rows[2]!.querySelector('.ui-explorer__stat-bar')).toBeNull();
    expect(rows[0]!.querySelector('.ui-explorer__stat-bar')).not.toBeNull();
  });

  it('shows the sizes in kilobytes', () => {
    expect(texts(page(statistics).querySelectorAll('table')[5]!, 'tbody td')).toEqual([
      'picoui/button',
      '32.0 kB',
      '11.0 kB',
    ]);
  });

  it('lists the development dependencies with their declared and installed versions', () => {
    const element = page(statistics);

    expect(texts(element.querySelectorAll('table')[6]!, 'tbody td')).toEqual([
      'typescript',
      '7.1.1-rc',
      '7.1.1-rc',
      'Checks the types',
      'vite',
      '^8.4.0',
      '8.4.1',
      'Builds the library',
    ]);
    expect(element.textContent).toContain('2 packages to build');
  });
});
