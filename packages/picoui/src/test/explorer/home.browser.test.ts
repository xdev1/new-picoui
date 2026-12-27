import { describe, expect, it, onTestFinished, vi } from 'vitest';

import german from '../../../locales/de.json' with { type: 'json' };
import english from '../../../locales/en.json' with { type: 'json' };
import { createHome } from '../../explorer/home/home.js';
import type { CheckboxElement, TextFieldElement } from '../../main/index.js';
import { createTheme } from '../../main/themes/index.js';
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

  it('shows the docs\' page "Testing" as a module of its own, after "Design tokens"', () => {
    const home = createHome([], () => {});

    document.body.replaceChildren(home.element);

    const labels = home.element.modules.map((module) => module.label);
    const testing = home.element.querySelector<HTMLElement>('[data-module="testing"]')!;

    expect(labels.slice(0, 6)).toEqual([
      'Introduction',
      'Getting started',
      'Components',
      'Design tokens',
      'Texts',
      'Testing',
    ]);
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

  it('shows the module "Lit", its demos running, each with its source', async () => {
    const home = createHome([], () => {});
    const provider = document.createElement('ui-app-root');

    home.element.slot = '';
    provider.append(home.element);
    document.body.replaceChildren(provider);

    const lit = home.element.querySelector<HTMLElement>('[data-module="lit"]')!;
    const demos = [...lit.querySelectorAll('[data-demo]')];

    expect(demos.every((demo) => demo.childElementCount === 0)).toBe(true);
    home.choose('lit');
    // Shown again: the demos run once.
    home.choose('');
    home.choose('lit');

    expect(lit.hidden).toBe(false);
    expect(demos).toHaveLength(4);
    expect(lit.querySelector('[data-demo] :not(:defined)')).toBeNull();
    demos.forEach((demo) => {
      expect(demo.parentElement!.nextElementSibling!.textContent).toContain('extends LitElement');
    });

    const inDemo = <E extends HTMLElement>(tag: string, selector: string) =>
      lit.querySelector(tag)!.shadowRoot!.querySelector<E>(selector)!;

    await vi.waitFor(() =>
      expect(
        [...inDemo('app-people-table', 'ui-data-table').querySelectorAll('strong')].map((name) => name.textContent),
      )
        .toEqual(['Ada Lovelace', 'Alan Turing', 'Grace Hopper'])
    );

    inDemo('app-sign-up', 'ui-button').click();

    await vi.waitFor(() => {
      expect(inDemo<TextFieldElement>('app-sign-up', 'ui-text-field').error).toBe('Please fill in this field.');
      expect(inDemo<CheckboxElement>('app-sign-up', 'ui-checkbox').error).toBe('Please accept the terms.');
    });
  });

  it('shows every key of the theme in "Design tokens", with its values, and follows the provider\'s theme', async () => {
    const home = createHome([], () => {});
    const provider = document.createElement('ui-app-root');

    // Without the cockpit, whose slot it is for.
    home.element.slot = '';
    provider.append(home.element);
    document.body.replaceChildren(provider);
    home.choose('design-tokens');

    const tokens = home.element.querySelector<HTMLElement>('[data-module="design-tokens"]')!;
    const rowOf = (key: string) =>
      [...tokens.querySelectorAll('tbody tr')].find((row) => row.querySelector('th > code')?.textContent === key)!;
    const texts = (key: string) => [...rowOf(key).querySelectorAll('td')].map((cell) => cell.textContent.trim());

    await vi.waitFor(() => expect(rowOf('textColor')).toBeDefined());
    expect([...tokens.querySelectorAll('tbody th > code')].map((key) => key.textContent).toSorted())
      .toEqual(Object.keys(createTheme()).toSorted());
    expect(tokens.querySelectorAll('.explorer__token-description:empty')).toHaveLength(0);
    expect(texts('borderColor')).toEqual(['#b2b8be', '#696a6c', '--ui-color-border']);
    expect(texts('buttonBorderRadius').slice(1)).toEqual(['5px', '--ui-radius-md']);

    provider.theme = createTheme({ borderColor: 'rebeccapurple' });
    await vi.waitFor(() => expect(texts('borderColor')).toEqual(['#663399', '#663399', '–']));
  });

  it('shows every text in "Texts": its default and its message in the chosen language, filtered', async () => {
    const home = createHome([], () => {});

    document.body.replaceChildren(home.element);
    home.choose('texts');

    const texts = home.element.querySelector<HTMLElement>('[data-module="texts"]')!;
    const keys = () => [...texts.querySelectorAll('tbody th > code')].map((key) => key.textContent);
    const cellOf = (key: string) =>
      [...texts.querySelectorAll('tbody tr')].find((row) => row.querySelector('th > code')?.textContent === key)!
        .querySelector('td')!;

    await vi.waitFor(() => expect(keys()).toContain('tooShort'));
    expect(keys().toSorted()).toEqual(Object.keys(english).toSorted());
    expect(texts.querySelector('[data-count]')!.textContent).toBe(`${keys().length} texts`);
    expect(cellOf('tooShort').querySelector('.explorer__text-default')!.textContent).toContain(
      '`Please enter at least',
    );
    expect(cellOf('tooShort').querySelector('.explorer__text-message')!.textContent).toBe(english.tooShort);
    expect(texts.querySelector('ui-heading[level="2"]')!.textContent).toBe('Fields');

    home.choose('texts', 'de');
    await vi.waitFor(() =>
      expect(cellOf('tooShort').querySelector('.explorer__text-message')!.textContent).toBe(german.tooShort)
    );
    expect(texts.querySelector('ui-select-field')!.value).toBe('de');

    const filter = texts.querySelector('ui-text-field')!;

    filter.value = 'datePickerNavNext monat';
    filter.dispatchEvent(new Event('input'));
    expect(keys()).toEqual(['datePickerNavNextMonth']);
    expect(texts.querySelector('[data-count]')!.textContent).toBe(`1 of ${Object.keys(english).length} texts`);

    filter.value = 'no such text';
    filter.dispatchEvent(new Event('input'));
    expect(keys()).toEqual([]);
    expect(texts.querySelector<HTMLElement>('ui-status-view')!.hidden).toBe(false);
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
