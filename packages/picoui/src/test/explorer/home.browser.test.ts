import { describe, expect, it } from 'vitest';

import { createHome } from '../../explorer/home/home.js';
import '../../main/ui/index.js';

describe('The home\'s modules', () => {
  it('shows the docs\' page "Testing" as a module of its own, after "Components"', () => {
    const home = createHome([], () => {});

    document.body.replaceChildren(home.element);

    const labels = home.element.modules.map((module) => module.label);
    const testing = home.element.querySelector<HTMLElement>('[data-module="testing"]')!;

    expect(labels.slice(0, 4)).toEqual(['Introduction', 'Getting started', 'Components', 'Testing']);
    expect(testing.hidden).toBe(true);

    home.choose('testing');

    expect(home.element.active).toBe('testing');
    expect(testing.hidden).toBe(false);
    expect(testing.querySelector('ui-heading[level="1"]')!.textContent).toBe('Testing');
    expect([...testing.querySelectorAll('ui-heading[level="2"]')].map((heading) => heading.textContent)).toEqual([
      'In jsdom',
      'In a browser',
    ]);
    expect(testing.textContent).toContain('picoui/testing/jsdom');

    // The link of "Getting started" leads here.
    const link = home.element.querySelector('[data-module="getting-started"] a[href="#home/testing"]');

    expect(link).not.toBeNull();
  });
});
