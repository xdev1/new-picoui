import { describe, expect, it, onTestFinished } from 'vitest';

import { createHome } from '../../explorer/home/home.js';
import '../../main/ui/index.js';

describe('The home\'s modules', () => {
  it('shows the hero in "Introduction", after the lead and before the first section', () => {
    const home = createHome([], () => {});

    document.body.replaceChildren(home.element);

    const hero = home.element.querySelector('[data-module="introduction"] .explorer__hero');

    expect(hero).not.toBeNull();
    expect(hero!.nextElementSibling!.matches('ui-heading[level="2"]')).toBe(true);
    expect(hero!.querySelector('ui-date-picker')).not.toBeNull();
  });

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

  it('has the frame\'s Back and Forward in "Specs" only, through the module\'s places in the history', async () => {
    const home = createHome([], () => {});

    document.body.replaceChildren(home.element);

    const frame = home.element;
    const moved = () =>
      new Promise((resolve) => navigation.addEventListener('currententrychange', resolve, { once: true }));
    const start = location.href;

    onTestFinished(() => history.replaceState(null, '', start));

    // Before the module's places: no step.
    home.choose('specs');
    expect([frame.back, frame.forward]).toEqual([null, null]);

    history.pushState(null, '', '#home/specs/types/theme');
    history.pushState(null, '', '#home/specs/types/menu');

    expect([frame.back, frame.forward]).toEqual([{}, null]);

    // The frame's own step: its event not canceled, a step in the history.
    const back = moved();

    frame.shadowRoot!.querySelector<HTMLElement>('.step')!.click();
    await back;

    expect(location.hash).toBe('#home/specs/types/theme');
    expect([frame.back, frame.forward]).toEqual([null, {}]);

    // Another module: none.
    home.choose('components');
    expect([frame.back, frame.forward]).toEqual([null, null]);
  });
});
