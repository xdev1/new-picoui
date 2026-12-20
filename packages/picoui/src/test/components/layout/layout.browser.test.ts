import { expect, it } from 'vitest';

import { CenterElement, FlankElement, GridElement, StackElement } from '../../../main/index.js';

customElements.define('browser-stack', class extends StackElement {});
customElements.define('browser-flank', class extends FlankElement {});
customElements.define('browser-grid', class extends GridElement {});
customElements.define('browser-center', class extends CenterElement {});

const box = (element: Element) => element.getBoundingClientRect();

it('stacks the children with the gap, in the text size around it', () => {
  document.body.innerHTML =
    '<div style="font-size: 10px"><browser-stack gap="large"><div style="height: 5px"></div><div></div></browser-stack></div>';

  const [first, second] = document.querySelectorAll('browser-stack > div');

  expect(box(second!).top - box(first!).bottom).toBe(20);
});

it('has a quarter of the text size as its smallest gap, and as the center\'s smallest gutter', () => {
  document.body.innerHTML = /* html */ `
    <div style="font-size: 16px">
      <browser-stack gap="extra-small"><div style="height: 5px"></div><div></div></browser-stack>
      <browser-center gutter="extra-small"></browser-center>
    </div>
  `;

  const [first, second] = document.querySelectorAll('browser-stack > div');

  expect(box(second!).top - box(first!).bottom).toBe(4);
  expect(getComputedStyle(document.querySelector('browser-center')!).paddingInlineStart).toBe('4px');
});

it('puts the flank beside the other child, and both below each other when the other one gets too narrow', () => {
  document.body.innerHTML = /* html */ `
    <browser-flank flank-width="100px" content-min-width="300px" gap="none" style="width: 500px">
      <div class="flank">Flank</div><div class="other">Other</div>
    </browser-flank>
  `;

  const flankElement = document.querySelector<FlankElement>('browser-flank')!;
  const flank = document.querySelector('.flank')!;
  const other = document.querySelector('.other')!;

  void flankElement.shadowRoot;
  // The flank grows by a thousandth of the room left (so it fills its line once they are stacked).
  expect(box(flank).width).toBeCloseTo(100, 0);
  expect(box(other).width).toBeCloseTo(400, 0);
  expect(box(other).top).toBe(box(flank).top);

  flankElement.style.width = '350px';
  expect([box(flank).width, box(other).width]).toEqual([350, 350]);
  expect(box(other).top).toBeGreaterThan(box(flank).top);
});

it('makes as many columns as fit, each at least the least width', () => {
  document.body.innerHTML = `<browser-grid min-column-width="100px" gap="none" style="width: 350px">${
    '<div>Cell</div>'.repeat(4)
  }</browser-grid>`;

  const grid = document.querySelector<GridElement>('browser-grid')!;
  const cells = [...grid.children];

  void grid.shadowRoot;
  // Three columns of 350 / 3 px: the fourth cell in the second row.
  expect(box(cells[0]!).width).toBeCloseTo(350 / 3, 1);
  expect(box(cells[3]!).top).toBeGreaterThan(box(cells[2]!).top);

  grid.style.width = '50px';
  expect(box(cells[0]!).width).toBe(50);
});
