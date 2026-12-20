import { expect, it } from 'vitest';

import { ColumnElement, ColumnsElement } from '../../../main/index.js';

customElements.define('plain-columns', class extends ColumnsElement {});
customElements.define('plain-column', class extends ColumnElement {});

function mount<E extends HTMLElement>(html: string): E {
  document.body.innerHTML = html;

  return document.body.firstElementChild as E;
}

// The rules of its values known only at run time (its `<style>`).
const lengthsOf = (element: HTMLElement) => element.shadowRoot!.querySelector('style')?.textContent ?? '';

it('has twelve columns of equal width by default', () => {
  const columns = mount<ColumnsElement>('<plain-columns></plain-columns>');

  expect([columns.columns, columns.gap, columns.align]).toEqual([12, 'medium', 'stretch']);
  expect(lengthsOf(columns)).toContain('grid-template-columns: repeat(12, minmax(0, 1fr))');

  columns.columns = 4;
  expect(columns.getAttribute('columns')).toBe('4');
  expect(lengthsOf(columns)).toContain('repeat(4, minmax(0, 1fr))');
});

it('takes only a whole number of columns of at least 1', () => {
  const columns = mount<ColumnsElement>('<plain-columns columns="0"></plain-columns>');

  expect(columns.columns).toBe(12);
  expect(() => (columns.columns = 2.5)).toThrow(RangeError);
  expect(() => (columns.columns = 0)).toThrow(RangeError);
});

it('spans every column by default, and its span cut to the columns', () => {
  const columns = mount<ColumnsElement>(
    '<plain-columns columns="6"><plain-column></plain-column><plain-column span="8"></plain-column></plain-columns>',
  );
  const [all, wide] = columns.children as unknown as [ColumnElement, ColumnElement];

  expect([all.span, all.spanMedium, all.start, all.rowSpan]).toEqual([Infinity, null, null, 1]);
  expect(all.hasAttribute('span')).toBe(false);
  expect(lengthsOf(all)).toContain('grid-column: span 6;');
  expect(lengthsOf(wide)).toContain('grid-column: span 6;');

  columns.columns = 12;
  void columns.shadowRoot;
  expect(lengthsOf(wide)).toContain('grid-column: span 8;');
});

it('takes the step below for a step it does not set', () => {
  const column = mount<ColumnElement>(
    '<plain-column span="12" span-medium="6" start="2" start-large="7" row-span="2"></plain-column>',
  );
  const css = lengthsOf(column).replaceAll(/\s+/g, ' ');

  expect(css).toContain(':host { grid-column: 2 / span 11; grid-row: span 2; }');
  expect(css).toContain('@container (min-width: 36em) { :host { grid-column: 2 / span 6; } }');
  expect(css).toContain('@container (min-width: 60em) { :host { grid-column: 7 / span 6; } }');
});

it('takes only a whole span and start of at least 1; a removed attribute is the default', () => {
  const column = mount<ColumnElement>('<plain-column span-medium="0" start="x"></plain-column>');

  expect([column.spanMedium, column.start]).toEqual([null, null]);
  expect(() => (column.span = 0)).toThrow(RangeError);
  expect(() => (column.start = 1.5)).toThrow(RangeError);

  column.spanLarge = 4;
  expect(column.getAttribute('span-large')).toBe('4');

  column.spanLarge = null;
  expect(column.hasAttribute('span-large')).toBe(false);
});
