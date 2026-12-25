import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ListDetailItem, SplitPanelElement } from '../../../main/index.js';
import { ListDetailElement } from '../../../main/index.js';

customElements.define('plain-list-detail', class extends ListDetailElement {});

const items: readonly ListDetailItem[] = [
  {
    id: 'a',
    label: 'Anna',
    description: 'The offer',
    detail: '10:42',
    group: 'Today',
    marked: true,
  },
  { id: 'b', label: 'Ben' },
  {
    id: 'c',
    label: 'Clara',
    group: 'Today',
    menu: [{ label: 'Delete' }],
  },
];

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html = '<plain-list-detail label="Mails"><p>Content</p></plain-list-detail>'): ListDetailElement {
  document.body.innerHTML = html;

  const list = document.body.firstElementChild as ListDetailElement;

  list.items = items;

  return list;
}

const find = (list: ListDetailElement, selector: string) => list.shadowRoot!.querySelector<HTMLElement>(selector);
const entry = (list: ListDetailElement, id: string) => find(list, `[data-id="${id}"]`)!;
const ids = (list: ListDetailElement) =>
  [...list.shadowRoot!.querySelectorAll<HTMLElement>('.entry')].map((each) => each.dataset['id']);

const press = (list: ListDetailElement, id: string, key: string) =>
  entry(list, id).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true }));

describe('ListDetailElement', () => {
  it('shows its entries under their groups, those without one first', () => {
    const list = mount();

    expect(ids(list)).toEqual(['b', 'a', 'c']);
    expect(find(list, '.group-label')!.textContent).toBe('Today');
    expect(find(list, 'section')!.getAttribute('aria-label')).toBe('Mails');
    expect(entry(list, 'a').textContent).toBe('AnnaNew10:42The offer');
    expect(entry(list, 'b').textContent).toBe('Ben');
  });

  it('says that there are no entries', () => {
    const list = mount();

    list.items = [];

    expect(find(list, '.no-items')!.textContent).toBe('No entries');
  });

  it('chooses the clicked entry after a `select` that does not bubble', () => {
    const list = mount();
    const chosen: string[] = [];
    const outside = vi.fn();

    list.addEventListener('select', (event) => chosen.push(`${event.detail.id}, before: ${list.selected}`));
    document.body.addEventListener('select', outside);
    entry(list, 'a').click();
    entry(list, 'a').click();

    expect(chosen).toEqual(['a, before: ']);
    expect(outside).not.toHaveBeenCalled();
    expect(list.getAttribute('selected')).toBe('a');
    expect(entry(list, 'a').getAttribute('aria-current')).toBe('true');
    expect(entry(list, 'b').hasAttribute('aria-current')).toBe(false);

    document.body.removeEventListener('select', outside);
  });

  it('keeps its choice when the app cancels `select`', () => {
    const list = mount();

    list.selected = 'b';
    list.addEventListener('select', (event) => event.preventDefault());
    entry(list, 'a').click();

    expect(list.selected).toBe('b');
  });

  it('shows the content while an entry is chosen, also one that is not in the list, else the slot `empty`', () => {
    const list = mount();
    const shown = () => ['slot:not([name])', 'slot[name="empty"]'].map((slot) => !find(list, slot)!.hidden);

    expect(shown()).toEqual([false, true]);

    list.selected = 'a';
    expect(shown()).toEqual([true, false]);

    list.items = items.slice(1);
    expect(shown()).toEqual([true, false]);
  });

  it('is one tab stop, in which the arrows, Home and End choose', () => {
    const list = mount();
    const stops = () => ids(list).filter((id) => entry(list, id!).tabIndex === 0);

    expect(stops()).toEqual(['b']);

    entry(list, 'b').focus();
    press(list, 'b', 'ArrowDown');
    expect([list.selected, stops()]).toEqual(['a', ['a']]);
    expect(list.shadowRoot!.activeElement).toBe(entry(list, 'a'));

    press(list, 'a', 'End');
    expect(list.selected).toBe('c');

    press(list, 'c', 'ArrowDown');
    expect(list.selected).toBe('c');

    press(list, 'c', 'Home');
    expect([list.selected, stops()]).toEqual(['b', ['b']]);

    // It follows a choice of the app.
    list.selected = 'c';
    expect(stops()).toEqual(['c']);
  });

  it('has a menu button for an entry with a menu, no tab stop', () => {
    const list = mount();
    const buttons = [...list.shadowRoot!.querySelectorAll<HTMLElement>('.row-menu')];

    expect(buttons.map((button) => [button.getAttribute('aria-label'), button.tabIndex])).toEqual([
      ['Actions for Clara', -1],
    ]);
  });

  it('shows the app\'s own look of an entry, its texts for assistive tech', () => {
    const list = mount();

    list.items = [{
      id: 'x',
      label: 'Xaver',
      detail: '9:00',
      marked: true,
      content: () => document.createTextNode('My look'),
    }];

    expect(entry(list, 'x').textContent).toBe('');
    expect(list.textContent).toContain('My look');
    expect(entry(list, 'x').getAttribute('aria-label')).toBe('Xaver');
    expect(entry(list, 'x').getAttribute('aria-description')).toBe('New, 9:00');
  });

  it('takes a CSS length as the list\'s width, nothing else', () => {
    const list = mount();

    list.listWidth = '30%';

    expect(list.getAttribute('list-width')).toBe('30%');
    expect(() => (list.listWidth = '1em; color: red')).toThrow(RangeError);
  });
});

describe('groups', () => {
  it('an action: a button at the end of its group\'s heading, named by its label', () => {
    const list = mount();
    const onSelect = vi.fn();

    list.groups = [{ name: 'Today', action: { icon: 'url(plus.svg)', label: 'New message', onSelect } }];

    const action = find(list, '.group-label .group-action')!;

    expect(action.getAttribute('aria-label')).toBe('New message');
    expect(action.closest('.group-label')!.textContent).toBe('Today');

    action.click();

    expect(onSelect).toHaveBeenCalledOnce();
    expect(list.selected).toBe('');
  });

  it('a named group shows without entries, and the named ones come before the others', () => {
    const list = mount();

    list.groups = [{ name: 'Drafts' }, { name: 'Today' }];
    list.items = [{ id: 'x', label: 'Xaver', group: 'Earlier' }, ...items];

    const headings = [...list.shadowRoot!.querySelectorAll('.group-label > span')].map((each) => each.textContent);

    expect(headings).toEqual(['Drafts', 'Today', 'Earlier']);
    expect(ids(list)).toEqual(['b', 'a', 'c', 'x']);
    expect(list.shadowRoot!.querySelector('.group-action')).toBeNull();
  });

  it('the line between the sides: this package\'s split panel, to drag only while `resizable`', () => {
    const list = mount();
    const panel = () => find(list, '.layout') as unknown as SplitPanelElement;

    expect([panel().position, panel().disabled, panel().min, panel().max]).toEqual(['20em', true, '', '']);
    expect(find(list, '.list')!.slot).toBe('start');

    list.resizable = true;

    expect(list.hasAttribute('resizable')).toBe(true);
    expect([panel().disabled, panel().min, panel().max, panel().label]).toEqual([
      false,
      '10em',
      '70%',
      'Resize the list',
    ]);

    // The user is done moving the line: the list has that width, and the app hears of it.
    const onResize = vi.fn();

    list.addEventListener('resize', onResize);
    panel().position = '25em';
    panel().dispatchEvent(new Event('change'));

    expect([list.listWidth, onResize.mock.calls.length]).toEqual(['25em', 1]);

    // A field's `change` in the content is none of it.
    list.querySelector('p')!.dispatchEvent(new Event('change', { bubbles: true }));
    panel().dispatchEvent(new Event('change'));

    expect(onResize).toHaveBeenCalledTimes(1);
  });
});
