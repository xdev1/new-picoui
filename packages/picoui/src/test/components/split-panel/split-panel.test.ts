import { describe, expect, it } from 'vitest';

import { SplitPanelElement } from '../../../main/index.js';

customElements.define('plain-split-panel', class extends SplitPanelElement {});

function mount(html: string): SplitPanelElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as SplitPanelElement;
}

const find = (panel: SplitPanelElement, selector: string) => panel.shadowRoot!.querySelector<HTMLElement>(selector)!;

describe('SplitPanelElement', () => {
  it('has two panes with their slots and a divider between them, a separator with a name', () => {
    const panel = mount(
      '<plain-split-panel><nav slot="start">Tree</nav><main slot="end">Table</main></plain-split-panel>',
    );
    const [start, divider, end] = [...find(panel, '.layout').children] as HTMLElement[];

    expect(start!.querySelector('slot')!.name).toBe('start');
    expect(end!.querySelector('slot')!.name).toBe('end');
    expect(divider!.getAttribute('role')).toBe('separator');
    expect(divider!.getAttribute('aria-label')).toBe('Resize');
    expect(divider!.getAttribute('aria-orientation')).toBe('vertical');
    expect(divider!.tabIndex).toBe(0);
    expect(panel.single).toBe(false);
  });

  it('gives the primary pane the position within its limits, as the layout\'s tracks', () => {
    const panel = mount('<plain-split-panel position="15em" min="10em" max="60%"></plain-split-panel>');

    expect(find(panel, '.layout').style.gridTemplateColumns).toBe('clamp(10em, 15em, 60%) auto minmax(0, 1fr)');

    panel.primary = 'end';
    panel.min = '';
    panel.max = '';

    expect(find(panel, '.layout').style.gridTemplateColumns).toBe('minmax(0, 1fr) auto clamp(0px, 15em, 100%)');

    panel.orientation = 'vertical';

    expect(find(panel, '.layout').style.gridTemplateRows).toBe('minmax(0, 1fr) auto clamp(0px, 15em, 100%)');
    expect(find(panel, '.divider').getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('names the divider by its label, and a disabled one cannot be focused', () => {
    const panel = mount('<plain-split-panel label="Resize the tree" disabled></plain-split-panel>');
    const divider = find(panel, '.divider');

    expect(divider.getAttribute('aria-label')).toBe('Resize the tree');
    expect(divider.hasAttribute('tabindex')).toBe(false);
    expect(divider.hasAttribute('aria-valuenow')).toBe(false);
  });

  it('takes an invalid attribute as the default, and throws for an invalid property', () => {
    const panel = mount(
      '<plain-split-panel position="1em; color: red" primary="middle" shown="none"></plain-split-panel>',
    );

    expect(panel.position).toBe('50%');
    expect(panel.primary).toBe('start');
    expect(panel.shown).toBe('end');

    expect(() => {
      panel.position = '';
    }).toThrow(RangeError);

    expect(() => {
      panel.min = '{';
    }).toThrow(RangeError);

    expect(() => {
      panel.orientation = 'diagonal' as never;
    }).toThrow(RangeError);
  });
});
