import { describe, expect, it } from 'vitest';

import { CenterElement, ClusterElement, FlankElement, GridElement, StackElement } from '../../../main/index.js';

customElements.define('plain-stack', class extends StackElement {});
customElements.define('plain-cluster', class extends ClusterElement {});
customElements.define('plain-flank', class extends FlankElement {});
customElements.define('plain-grid', class extends GridElement {});
customElements.define('plain-center', class extends CenterElement {});

function mount<E extends HTMLElement>(html: string): E {
  document.body.innerHTML = html;

  return document.body.firstElementChild as E;
}

// The rules of its values known only at run time (its `<style>`).
const lengthsOf = (element: HTMLElement) => element.shadowRoot!.querySelector('style')?.textContent ?? '';

describe('the layout elements', () => {
  it('show their children in their slot, with their defaults', () => {
    const stack = mount<StackElement>('<plain-stack><p>A</p><p>B</p></plain-stack>');

    expect(stack.shadowRoot!.querySelector('slot')).not.toBeNull();
    expect([stack.gap, stack.align]).toEqual(['medium', 'stretch']);

    const cluster = mount<ClusterElement>('<plain-cluster></plain-cluster>');

    expect([cluster.gap, cluster.align, cluster.justify]).toEqual(['medium', 'center', 'start']);
  });

  it('reflect their values; an invalid one throws, an invalid attribute is the default', () => {
    const cluster = mount<ClusterElement>('<plain-cluster gap="huge" justify="around"></plain-cluster>');

    expect([cluster.gap, cluster.justify]).toEqual(['medium', 'start']);

    cluster.gap = 'small';
    cluster.justify = 'space-between';
    expect([cluster.getAttribute('gap'), cluster.getAttribute('justify')]).toEqual(['small', 'space-between']);
    expect(() => (cluster.align = 'middle' as never)).toThrow(RangeError);
  });

  it('take every step of the gap scale, also as the center\'s gutter', () => {
    const stack = mount<StackElement>('<plain-stack gap="extra-small"></plain-stack>');

    expect(stack.gap).toBe('extra-small');

    for (const gap of ['none', 'extra-small', 'small', 'medium', 'large'] as const) {
      stack.gap = gap;
      expect(stack.getAttribute('gap')).toBe(gap);
    }

    const center = mount<CenterElement>('<plain-center gutter="extra-small"></plain-center>');

    expect(center.gutter).toBe('extra-small');
  });

  it('take only a CSS length for a width, never a rule', () => {
    const grid = mount<GridElement>('<plain-grid min-column-width="1em; } :host { color: red"></plain-grid>');

    expect(grid.minColumnWidth).toBe('15em');
    expect(() => (grid.minColumnWidth = '10em } x {')).toThrow(RangeError);

    grid.minColumnWidth = 'min(12rem, 40%)';
    expect(lengthsOf(grid)).toContain('repeat(auto-fill, minmax(min(min(12rem, 40%), 100%), 1fr))');
  });

  it('give a flank its width, on the side it is on', () => {
    const flank = mount<FlankElement>('<plain-flank flank-width="15em"><nav></nav><main></main></plain-flank>');

    expect(lengthsOf(flank)).toMatch(/::slotted\(:first-child\) \{\s*flex-basis: 15em;/);
    expect(lengthsOf(flank)).toMatch(/::slotted\(:last-child\) \{\s*min-inline-size: 50%;/);

    flank.side = 'end';
    flank.flankWidth = '';
    expect(lengthsOf(flank)).toMatch(/::slotted\(:last-child\) \{\s*flex-basis: auto;/);
  });

  it('give a center its widest content and its gutter', () => {
    const center = mount<CenterElement>('<plain-center max-width="40em" gutter="small"></plain-center>');

    expect(lengthsOf(center)).toContain('max-inline-size: 40em;');
    expect(center.gutter).toBe('small');

    center.gutter = 'large';
    expect(center.getAttribute('gutter')).toBe('large');
  });
});
