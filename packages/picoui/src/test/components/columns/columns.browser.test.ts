import { expect, it } from 'vitest';

import { ColumnElement, ColumnsElement } from '../../../main/index.js';

customElements.define('browser-columns', class extends ColumnsElement {});
customElements.define('browser-column', class extends ColumnElement {});

// Reading an element's shadow root runs its pending render (renders are batched).
function box(element: Element): DOMRect {
  for (const each of document.querySelectorAll('browser-columns, browser-column')) {
    void each.shadowRoot;
  }

  return element.getBoundingClientRect();
}

function mount(width: number, columns: string): ColumnsElement {
  document.body.innerHTML =
    `<browser-columns gap="none" style="width: ${width}px; font-size: 16px">${columns}</browser-columns>`;

  return document.querySelector('browser-columns')!;
}

it('gives each column its span of the twelve columns', () => {
  mount(1200, '<browser-column span="8"></browser-column><browser-column span="4"></browser-column>');

  const [main, side] = document.querySelectorAll('browser-column');

  expect(box(main!).width).toBe(800);
  expect(box(side!).width).toBe(400);
  expect(box(side!).left).toBe(box(main!).right);
});

it('follows its own width: the medium step from 36em, the large one from 60em', () => {
  const columns = mount(400, '<browser-column span-medium="6" span-large="4"></browser-column>');
  const column = document.querySelector('browser-column')!;

  expect(box(column).width).toBe(400);

  columns.style.width = '600px';
  expect(box(column).width).toBe(300);

  columns.style.width = '960px';
  expect(box(column).width).toBe(320);
});

it('starts a column in its start column, and spans rows', () => {
  mount(
    1200,
    /* html */ `
    <browser-column class="tall" span="3" row-span="2"><div style="height: 100px"></div></browser-column>
    <browser-column class="moved" span="3" start="7"><div style="height: 40px"></div></browser-column>
    <browser-column class="next" span="3" start="4"><div style="height: 40px"></div></browser-column>
  `,
  );

  const tall = document.querySelector('.tall')!;
  const moved = document.querySelector('.moved')!;
  const next = document.querySelector('.next')!;

  const left = box(document.querySelector('browser-columns')!).left;

  expect(box(moved).left - left).toBe(600);
  expect(box(next).left - left).toBe(300);
  expect(box(next).top).toBe(box(tall).top + 50);
  expect(box(tall).height).toBe(100);
});

it('has the gap between its columns, and no more columns for a span larger than its own', () => {
  mount(500, '<browser-column span="2"></browser-column><browser-column span="99"></browser-column>');

  const columns = document.querySelector<ColumnsElement>('browser-columns')!;

  columns.columns = 2;
  columns.gap = 'large';

  const [first, second] = document.querySelectorAll('browser-column');

  expect(box(first!).width).toBe(500);
  expect(box(second!).width).toBe(500);
  expect(box(second!).top - box(first!).bottom).toBe(32);
});
