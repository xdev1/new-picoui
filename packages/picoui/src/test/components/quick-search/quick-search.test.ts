import { afterEach, describe, expect, it, vi } from 'vitest';

import type { QuickSearchItem, QuickSearchSelectDetail } from '../../../main/index.js';
import { QuickSearchElement } from '../../../main/index.js';

customElements.define('plain-quick-search', class extends QuickSearchElement {});

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

const items: QuickSearchItem[] = [
  { id: 'boards', label: 'Boards', description: 'All boards and their members', group: 'Meetings' },
  { id: 'home', label: 'Home' },
  { id: 'keyboards', label: 'Keyboards', group: 'Inventory' },
  { id: 'minutes', label: 'Minutes', description: 'Of every board meeting', group: 'Meetings' },
];

function mount(html = '<plain-quick-search></plain-quick-search>'): QuickSearchElement {
  document.body.innerHTML = html;

  const search = document.body.querySelector<QuickSearchElement>('plain-quick-search')!;

  search.items = items;

  return search;
}

const dialogOf = (search: QuickSearchElement) => search.shadowRoot!.querySelector('dialog')!;
const inputOf = (search: QuickSearchElement) => search.shadowRoot!.querySelector<HTMLInputElement>('[part="input"]')!;
const optionsOf = (
  search: QuickSearchElement,
) => [...search.shadowRoot!.querySelectorAll<HTMLElement>('[part="option"]')];
const labelsOf = (search: QuickSearchElement) =>
  optionsOf(search).map((option) => option.querySelector('.label')!.textContent);
const statusOf = (search: QuickSearchElement) => search.shadowRoot!.querySelector('[part="status"]')!.textContent;
const activeOf = (search: QuickSearchElement) =>
  search.shadowRoot!.querySelector('[part="option"][data-active] .label')?.textContent;

function type(search: QuickSearchElement, text: string): void {
  const input = inputOf(search);

  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function press(search: QuickSearchElement, key: string): void {
  inputOf(search).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

function pressOnPage(init: KeyboardEventInit, target: Element = document.body): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { bubbles: true, composed: true, cancelable: true, ...init });

  target.dispatchEvent(event);

  return event;
}

describe('QuickSearchElement', () => {
  it('shows nothing while closed', () => {
    const search = mount();

    expect(search.open).toBe(false);
    expect(dialogOf(search).open).toBe(false);
    expect(dialogOf(search).childElementCount).toBe(0);
  });

  it('opens with every entry, those without a group first, then by group', () => {
    const search = mount();

    search.open = true;

    expect(dialogOf(search).open).toBe(true);
    expect(search.hasAttribute('open')).toBe(true);
    expect(labelsOf(search)).toEqual(['Home', 'Boards', 'Minutes', 'Keyboards']);
    expect([...search.shadowRoot!.querySelectorAll('[part="heading"]')].map((heading) => heading.textContent)).toEqual([
      'Meetings',
      'Inventory',
    ]);
    expect(statusOf(search)).toBe('4 results');
  });

  it('shows the recent entries first while nothing is typed, under their heading, and not twice', () => {
    const search = mount();

    search.recent = ['minutes', 'gone', 'home', 'minutes'];
    search.open = true;

    expect(labelsOf(search)).toEqual(['Minutes', 'Home', 'Boards', 'Keyboards']);
    expect([...search.shadowRoot!.querySelectorAll('[part="heading"]')].map((heading) => heading.textContent))
      .toEqual(['Recent', 'Meetings', 'Inventory']);
    expect(activeOf(search)).toBe('Minutes');

    // With a text they are entries like the others.
    type(search, 'boa');
    expect(labelsOf(search)).toEqual(['Boards', 'Minutes', 'Keyboards']);
    expect(search.shadowRoot!.querySelector('[part="heading"]')!.textContent).toBe('Meetings');

    type(search, '');
    search.recent = [];
    expect(labelsOf(search)).toEqual(['Home', 'Boards', 'Minutes', 'Keyboards']);
  });

  it('names the dialog and the field, by its texts or the app\'s', () => {
    const search = mount();

    search.open = true;

    expect(dialogOf(search).getAttribute('aria-label')).toBe('Search');
    expect(inputOf(search).placeholder).toBe('Search…');

    search.label = 'Find a page';
    search.placeholder = 'Pages and customers';

    expect(dialogOf(search).getAttribute('aria-label')).toBe('Find a page');
    expect(inputOf(search).placeholder).toBe('Pages and customers');
  });

  it('shows the entries with every typed word, the best match first, and marks the words', () => {
    const search = mount();

    search.open = true;
    type(search, 'boa');

    // "Boards" starts with it, "Keyboards" contains it, "Minutes" has it in its description.
    expect(labelsOf(search)).toEqual(['Boards', 'Minutes', 'Keyboards']);
    expect(optionsOf(search)[0]!.querySelector('mark')!.textContent).toBe('Boa');
    expect(optionsOf(search)[2]!.querySelector('mark')!.textContent).toBe('boa');
    expect(statusOf(search)).toBe('3 results');

    type(search, 'board meetings');

    expect(labelsOf(search)).toEqual(['Boards', 'Minutes']);

    type(search, 'nothing');

    expect(labelsOf(search)).toEqual([]);
    expect(statusOf(search)).toBe('No matches');
  });

  it('highlights the first entry, and moves with the arrow keys around the ends', () => {
    const search = mount();

    search.open = true;

    expect(activeOf(search)).toBe('Home');
    expect(inputOf(search).getAttribute('aria-activedescendant')).toBe(optionsOf(search)[0]!.id);

    press(search, 'ArrowDown');

    expect(activeOf(search)).toBe('Boards');
    expect(optionsOf(search)[1]!.getAttribute('aria-selected')).toBe('true');

    press(search, 'ArrowUp');
    press(search, 'ArrowUp');

    expect(activeOf(search)).toBe('Keyboards');

    press(search, 'ArrowDown');

    expect(activeOf(search)).toBe('Home');

    press(search, 'PageDown');

    expect(activeOf(search)).toBe('Keyboards');
  });

  it('fires `select` for the chosen entry and closes', () => {
    const search = mount();
    const chosen: QuickSearchSelectDetail[] = [];

    search.items = [{ id: 'home', label: 'Home', href: '#home' }, { id: 'boards', label: 'Boards' }];
    search.addEventListener('select', (event) => {
      event.preventDefault();
      chosen.push(event.detail);
    });

    search.open = true;
    press(search, 'Enter');

    expect(chosen).toEqual([{ id: 'home', href: '#home' }]);
    expect(search.open).toBe(false);
    expect(dialogOf(search).open).toBe(false);

    search.open = true;
    optionsOf(search)[1]!.click();

    expect(chosen[1]).toEqual({ id: 'boards' });
  });

  it('calls an entry\'s `onSelect` in place of `select`', () => {
    const search = mount();
    const onSelect = vi.fn();
    const select = vi.fn();

    search.items = [{ id: 'new', label: 'New board', href: '#new', onSelect }];
    search.addEventListener('select', select);
    search.open = true;
    press(search, 'Enter');

    expect(onSelect).toHaveBeenCalledOnce();
    expect(select).not.toHaveBeenCalled();
    expect(search.open).toBe(false);
  });

  it('fires `toggle` when it opens and closes, also when the dialog is closed (Escape)', () => {
    const search = mount();
    const states: boolean[] = [];

    search.addEventListener('toggle', () => states.push(search.open));
    search.open = true;
    void search.shadowRoot;

    dialogOf(search).close();
    void search.shadowRoot;

    expect(states).toEqual([true, false]);
    expect(search.open).toBe(false);
  });

  it('opens empty again', () => {
    const search = mount();

    search.open = true;
    type(search, 'boa');
    search.open = false;
    void search.shadowRoot;
    search.open = true;

    expect(inputOf(search).value).toBe('');
    expect(labelsOf(search)).toHaveLength(4);
  });

  it('has an appearance: an invalid attribute is the default, an invalid property throws', () => {
    const search = mount('<plain-quick-search appearance="dark"></plain-quick-search>');

    search.open = true;
    expect([search.appearance, dialogOf(search).dataset['appearance']]).toEqual(['dark', 'dark']);

    search.setAttribute('appearance', 'pink');
    expect([search.appearance, dialogOf(search).dataset['appearance']]).toEqual(['default', 'default']);
    expect(() => {
      search.appearance = 'pink' as 'dark';
    }).toThrow(RangeError);
  });

  describe('load', () => {
    it('asks for the typed text after a pause, and shows its entries after the items\'', async () => {
      vi.useFakeTimers();

      const search = mount();
      const load = vi.fn(async (query: string) => [{ id: 'c1', label: `Customer ${query}`, group: 'Customers' }]);

      search.load = load;
      search.open = true;

      expect(load).not.toHaveBeenCalled();

      type(search, 'bo');
      type(search, 'boa');

      expect(statusOf(search)).toBe('Loading…');

      await vi.advanceTimersByTimeAsync(200);

      expect(load).toHaveBeenCalledOnce();
      expect(load.mock.calls[0]![0]).toBe('boa');
      expect(labelsOf(search)).toEqual(['Boards', 'Minutes', 'Keyboards', 'Customer boa']);
      expect(statusOf(search)).toBe('4 results');
    });

    it('aborts the request of an older text, and of a closed quick search', async () => {
      vi.useFakeTimers();

      const search = mount();
      const signals: AbortSignal[] = [];

      search.load = (_query, signal) => {
        signals.push(signal);

        return new Promise(() => {});
      };

      search.open = true;
      type(search, 'a');
      await vi.advanceTimersByTimeAsync(200);
      type(search, 'ab');
      await vi.advanceTimersByTimeAsync(200);

      expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);

      search.open = false;
      void search.shadowRoot;

      expect(signals[1]!.aborted).toBe(true);
    });

    it('says that a load failed', async () => {
      vi.useFakeTimers();

      const search = mount();
      const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

      search.load = () => Promise.reject(new Error('offline'));
      search.open = true;
      type(search, 'boa');
      await vi.advanceTimersByTimeAsync(200);

      expect(statusOf(search)).toBe('The results could not be loaded.');
      expect(labelsOf(search)).toEqual(['Boards', 'Minutes', 'Keyboards']);
      expect(logged).toHaveBeenCalledOnce();

      logged.mockRestore();
    });
  });

  describe('shortcut', () => {
    it('opens and closes by Ctrl+K anywhere on the page', () => {
      const search = mount();
      const event = pressOnPage({ key: 'k', ctrlKey: true });

      expect(search.open).toBe(true);
      expect(event.defaultPrevented).toBe(true);

      pressOnPage({ key: 'k', ctrlKey: true });

      expect(search.open).toBe(false);
    });

    it('leaves a key alone that the app canceled, and another key', () => {
      const search = mount();

      document.body.addEventListener('keydown', (event) => event.preventDefault(), { once: true });
      pressOnPage({ key: 'k', ctrlKey: true });
      pressOnPage({ key: 'k' });
      pressOnPage({ key: 'j', ctrlKey: true });

      expect(search.open).toBe(false);
    });

    it('takes another key, which does nothing while the user types when it has no modifier', () => {
      const search = mount('<input /><plain-quick-search shortcut="/"></plain-quick-search>');

      pressOnPage({ key: '/' }, document.querySelector('input')!);

      expect(search.open).toBe(false);

      pressOnPage({ key: 'k', ctrlKey: true });

      expect(search.open).toBe(false);

      pressOnPage({ key: '/' });

      expect(search.open).toBe(true);
    });

    it('has none with an empty one, and none once it is out of the page', () => {
      const search = mount('<plain-quick-search shortcut=""></plain-quick-search>');

      pressOnPage({ key: 'k', ctrlKey: true });

      expect(search.open).toBe(false);

      search.shortcut = 'Mod+K';
      search.remove();
      pressOnPage({ key: 'k', ctrlKey: true });

      expect(search.open).toBe(false);
    });

    it('writes it in one spelling, takes an invalid attribute as the default and throws for an invalid property', () => {
      const search = mount('<plain-quick-search shortcut="shift + mod + p"></plain-quick-search>');

      expect(search.shortcut).toBe('Mod+Shift+P');
      expect(search.shortcutLabel).toBe('Ctrl Shift P');

      search.setAttribute('shortcut', 'Hyper+K');

      expect(search.shortcut).toBe('Mod+K');
      expect(search.shortcutLabel).toBe('Ctrl K');
      expect(() => {
        search.shortcut = 'Mod';
      }).toThrow(RangeError);

      search.shortcut = '';

      expect(search.shortcutLabel).toBe('');
    });
  });
});
