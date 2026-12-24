import { afterEach, describe, expect, it, vi } from 'vitest';

import { createCombo } from '../../../../main/components/shared/combo/create-combo.js';
import type { Combo, ComboConfig, ComboState } from '../../../../main/components/shared/combo/types.js';

type Fruit = { id: number; name: string; color: string; soldOut?: boolean };

const fruitList: readonly Fruit[] = [
  { id: 1, name: 'Apple', color: 'Red' },
  { id: 2, name: 'Banana', color: 'Yellow' },
  { id: 3, name: 'Cherry', color: 'Red', soldOut: true },
  { id: 4, name: 'Lemon', color: 'Yellow' },
  { id: 5, name: 'Blueberry', color: 'Blue' },
];

type Mounted<T> = {
  combo: Combo<T>;
  input: HTMLInputElement;
  popup: HTMLElement;
  chips: HTMLElement;
};

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

type MountConfig<T> = Omit<ComboConfig<T>, 'inputElement' | 'popupContainer' | 'render'>;

// The client's side, as plain DOM: the listbox with its options, a status line, and the chips.
function mount<T>(config: MountConfig<T>): Mounted<T> {
  const input = document.createElement('input');
  const popup = document.createElement('div');
  const chips = document.createElement('div');
  const label = config.getLabel ?? String;

  document.body.append(chips, input, popup);
  input.focus();

  const render = (state: ComboState<T>) => {
    const listbox = document.createElement('div');
    const status = document.createElement('div');

    listbox.id = state.listboxId;
    listbox.setAttribute('role', 'listbox');

    state.options.forEach((item, index) => {
      const option = document.createElement('div');

      option.id = state.optionId(index);
      option.className = 'option';
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', String(state.isSelected(item)));
      option.toggleAttribute('data-active', index === state.activeIndex);
      option.textContent = label(item);
      option.addEventListener('click', () => combo.pick(index));
      option.addEventListener('pointermove', () => combo.highlight(index));
      listbox.append(option);
    });

    status.className = 'status';
    status.textContent = state.error
      ? 'Failed'
      : state.loading
      ? 'Loading…'
      : state.options.length === 0 && state.query !== ''
      ? 'No matches'
      : '';

    popup.replaceChildren(listbox, status);

    chips.replaceChildren(
      ...(state.multiple ? state.selected : []).map((item) => {
        const chip = document.createElement('span');
        const remove = document.createElement('button');

        chip.className = 'chip';
        chip.textContent = label(item);
        remove.addEventListener('click', () => combo.remove(item));
        chip.append(remove);

        return chip;
      }),
    );
  };

  const combo: Combo<T> = createCombo({ inputElement: input, popupContainer: popup, render, ...config });

  return { combo, input, popup, chips };
}

function fruits(config: Partial<MountConfig<Fruit>> = {}): Mounted<Fruit> {
  return mount<Fruit>({
    items: fruitList,
    getValue: (fruit) => fruit.id,
    getLabel: (fruit) => fruit.name,
    isDisabled: (fruit) => fruit.soldOut === true,
    ...config,
  });
}

function press(input: HTMLInputElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });

  input.dispatchEvent(event);

  return event;
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

const optionTexts = (popup: HTMLElement) => [...popup.querySelectorAll('.option')].map((option) => option.textContent);

const active = (popup: HTMLElement) => popup.querySelector('.option[data-active]')?.textContent;

const chipTexts = (chips: HTMLElement) => [...chips.querySelectorAll('.chip')].map((chip) => chip.textContent);

const expanded = (input: HTMLInputElement) => input.getAttribute('aria-expanded');

const settle = () => vi.advanceTimersByTimeAsync(1000);

describe('createCombo', () => {
  it('sets the ARIA of a combobox on the input', () => {
    const { input, popup } = fruits();

    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    expect(input.getAttribute('aria-controls')).toBe(popup.querySelector('[role="listbox"]')!.id);
    expect(expanded(input)).toBe('false');
    expect(popup.getAttribute('popover')).toBe('manual');
  });

  it('opens with ↓ and highlights the first option', () => {
    const { input, popup } = fruits();

    press(input, 'ArrowDown');

    expect(expanded(input)).toBe('true');
    expect(optionTexts(popup)).toEqual(['Apple', 'Banana', 'Cherry', 'Lemon', 'Blueberry']);
    expect(active(popup)).toBe('Apple');
    expect(input.getAttribute('aria-activedescendant')).toBe(popup.querySelector('[data-active]')!.id);
  });

  it('opens with ↑ at the last option, with Alt+↓ without a highlight', () => {
    const { input, popup } = fruits();

    press(input, 'ArrowUp');
    expect(active(popup)).toBe('Blueberry');

    press(input, 'ArrowUp', { altKey: true });
    expect(expanded(input)).toBe('false');

    press(input, 'ArrowDown', { altKey: true });
    expect(expanded(input)).toBe('true');
    expect(active(popup)).toBeUndefined();
  });

  it('skips disabled options and does not wrap around', () => {
    const { input, popup } = fruits();

    press(input, 'ArrowDown');
    press(input, 'ArrowDown');
    press(input, 'ArrowDown');
    expect(active(popup)).toBe('Lemon');

    press(input, 'ArrowDown');
    press(input, 'ArrowDown');
    expect(active(popup)).toBe('Blueberry');
  });

  it('picks with Enter: the label in the input, closed, onChange', () => {
    const onChange = vi.fn();
    const { combo, input } = fruits({ onChange });

    press(input, 'ArrowDown');
    press(input, 'ArrowDown');
    press(input, 'Enter');

    expect(input.value).toBe('Banana');
    expect(expanded(input)).toBe('false');
    expect(combo.state.selected.map((fruit) => fruit.name)).toEqual(['Banana']);
    expect(onChange).toHaveBeenCalledWith([fruitList[1]]);
  });

  it('opens at the picked option', () => {
    const { input, popup } = fruits({ selected: [fruitList[3]!] });

    expect(input.value).toBe('Lemon');
    press(input, 'ArrowDown');
    expect(active(popup)).toBe('Lemon');
  });

  it('Enter on a closed editable combobox does nothing (the form submits)', () => {
    const { input } = fruits();

    expect(press(input, 'Enter').defaultPrevented).toBe(false);
  });

  it('typing filters and highlights the first match; no matches says so', () => {
    const { input, popup } = fruits();

    type(input, 'an');
    expect(optionTexts(popup)).toEqual(['Banana']);
    expect(active(popup)).toBe('Banana');

    type(input, 'xyz');
    expect(optionTexts(popup)).toEqual([]);
    expect(popup.querySelector('.status')!.textContent).toBe('No matches');
  });

  it('Escape closes and keeps the value; closed, it clears the text', () => {
    const { combo, input } = fruits({ selected: [fruitList[0]!] });

    type(input, 'Ba');
    press(input, 'Escape');
    expect(expanded(input)).toBe('false');
    expect(combo.state.selected).toEqual([fruitList[0]]);

    press(input, 'Escape');
    expect(input.value).toBe('');
  });

  it('on blur, unpicked text goes back to the label; an emptied input clears the pick', () => {
    const onChange = vi.fn();
    const { combo, input } = fruits({ selected: [fruitList[0]!], onChange });

    type(input, 'Ba');
    input.dispatchEvent(new FocusEvent('blur'));
    expect(input.value).toBe('Apple');
    expect(onChange).not.toHaveBeenCalled();

    type(input, '');
    input.dispatchEvent(new FocusEvent('blur'));
    expect(combo.state.selected).toEqual([]);
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('Tab closes without picking', () => {
    const { combo, input } = fruits();

    press(input, 'ArrowDown');
    expect(press(input, 'Tab').defaultPrevented).toBe(false);
    expect(expanded(input)).toBe('false');
    expect(combo.state.selected).toEqual([]);
  });

  it('a click on an option picks it; a disabled one is not picked', () => {
    const { combo, input, popup } = fruits();

    press(input, 'ArrowDown');
    popup.querySelectorAll<HTMLElement>('.option')[2]!.click();
    expect(combo.state.selected).toEqual([]);

    popup.querySelectorAll<HTMLElement>('.option')[3]!.click();
    expect(combo.state.selected).toEqual([fruitList[3]]);
  });

  it('orders the options by their groups; the keyboard follows that order', () => {
    const { input, popup } = fruits({ getGroup: (fruit) => fruit.color });

    press(input, 'ArrowDown');
    expect(optionTexts(popup)).toEqual(['Apple', 'Cherry', 'Banana', 'Lemon', 'Blueberry']);

    press(input, 'ArrowDown');
    expect(active(popup)).toBe('Banana');
  });

  it('plain strings need no accessors', () => {
    const { combo, input, popup } = mount({ items: ['Red', 'Green', 'Blue'] });

    type(input, 'e');
    expect(optionTexts(popup)).toEqual(['Red', 'Green', 'Blue']);
    press(input, 'Enter');
    expect(combo.state.selected).toEqual(['Red']);
  });
});

describe('multiple', () => {
  it('toggles, stays open, shows chips', () => {
    const onChange = vi.fn();
    const { combo, input, chips } = fruits({ multiple: true, onChange });

    press(input, 'ArrowDown');
    press(input, 'Enter');
    press(input, 'ArrowDown');
    press(input, 'Enter');

    expect(expanded(input)).toBe('true');
    expect(chipTexts(chips)).toEqual(['Apple', 'Banana']);
    expect(onChange).toHaveBeenLastCalledWith([fruitList[0], fruitList[1]]);

    press(input, 'Enter');
    expect(combo.state.selected).toEqual([fruitList[0]]);
  });

  it('a pick clears the typed text, the highlight stays on the picked option', () => {
    const { input, popup } = fruits({ multiple: true });

    type(input, 'lem');
    press(input, 'Enter');

    expect(input.value).toBe('');
    expect(optionTexts(popup)).toHaveLength(5);
    expect(active(popup)).toBe('Lemon');
  });

  it('Backspace in an empty input removes the last chip; × removes its chip', () => {
    const { combo, input, chips } = fruits({ multiple: true, selected: [fruitList[0]!, fruitList[1]!, fruitList[3]!] });

    press(input, 'Backspace');
    expect(chipTexts(chips)).toEqual(['Apple', 'Banana']);

    chips.querySelector<HTMLButtonElement>('.chip button')!.click();
    expect(combo.state.selected).toEqual([fruitList[1]]);
  });
});

describe('a select (editable: false)', () => {
  it('is read-only; Enter and Space open, Space picks', () => {
    const { combo, input } = fruits({ editable: false });

    expect(input.readOnly).toBe(true);
    expect(input.hasAttribute('aria-autocomplete')).toBe(false);

    press(input, 'Enter');
    expect(expanded(input)).toBe('true');

    press(input, ' ');
    expect(combo.state.selected).toEqual([fruitList[0]]);
  });

  it('typing jumps to an option by its first letters', () => {
    vi.useFakeTimers();

    const { input, popup } = fruits({ editable: false });

    press(input, 'b');
    expect(active(popup)).toBe('Banana');

    press(input, 'b');
    expect(active(popup)).toBe('Blueberry');

    vi.advanceTimersByTime(600);
    press(input, 'l');
    press(input, 'e');
    expect(active(popup)).toBe('Lemon');
  });

  it('Home and End go to the first and the last option', () => {
    const { input, popup } = fruits({ editable: false });

    press(input, 'End');
    expect(active(popup)).toBe('Blueberry');

    press(input, 'Home');
    expect(active(popup)).toBe('Apple');
  });

  it('Left and Right move no caret in a select, only in an editable input', () => {
    const isPrevented = (input: HTMLInputElement, init: KeyboardEventInit) =>
      !input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
    const select = fruits({ editable: false }).input;

    expect(isPrevented(select, { key: 'ArrowLeft' })).toBe(true);
    expect(isPrevented(select, { key: 'ArrowRight' })).toBe(true);
    expect(isPrevented(select, { key: 'ArrowLeft', altKey: true })).toBe(false);
    expect(isPrevented(fruits().input, { key: 'ArrowRight' })).toBe(false);
  });

  it('a click toggles the popup', () => {
    const { input } = fruits({ editable: false });

    input.click();
    expect(expanded(input)).toBe('true');

    input.click();
    expect(expanded(input)).toBe('false');
  });
});

describe('a source', () => {
  it('loads on opening and after typing (debounced), aborting the older query', async () => {
    vi.useFakeTimers();

    const queries: string[] = [];
    const signals: AbortSignal[] = [];

    const { input, popup } = fruits({
      items: (query, { signal }) => {
        queries.push(query);
        signals.push(signal);

        return new Promise((resolve) =>
          setTimeout(() => resolve(fruitList.filter((fruit) => fruit.name.toLowerCase().includes(query))), 300)
        );
      },
    });

    press(input, 'ArrowDown');
    expect(queries).toEqual(['']);

    await vi.advanceTimersByTimeAsync(150);
    expect(popup.querySelector('.status')!.textContent).toBe('Loading…');

    await settle();
    expect(optionTexts(popup)).toHaveLength(5);
    expect(active(popup)).toBe('Apple');

    type(input, 'b');
    type(input, 'bl');
    await vi.advanceTimersByTimeAsync(100);
    expect(queries).toEqual(['']);

    await vi.advanceTimersByTimeAsync(150);
    expect(queries).toEqual(['', 'bl']);

    type(input, 'ban');
    await vi.advanceTimersByTimeAsync(250);
    expect(signals[1]!.aborted).toBe(true);

    await settle();
    expect(optionTexts(popup)).toEqual(['Banana']);
  });

  it('says when loading failed', async () => {
    vi.useFakeTimers();

    const { input, popup } = fruits({ items: () => Promise.reject(new Error('offline')) });

    press(input, 'ArrowDown');
    await settle();

    expect(popup.querySelector('.status')!.textContent).toBe('Failed');
    expect(expanded(input)).toBe('true');
  });
});

describe('the client', () => {
  it('gets the ids for the ARIA', () => {
    const { combo, input, popup } = fruits();

    press(input, 'ArrowDown');

    expect(popup.querySelector('[role="listbox"]')!.id).toBe(combo.state.listboxId);
    expect(input.getAttribute('aria-activedescendant')).toBe(combo.state.optionId(0));
  });

  it('highlights by highlight(), never a disabled option', () => {
    const { combo, input, popup } = fruits();

    press(input, 'ArrowDown');
    combo.highlight(3);
    expect(active(popup)).toBe('Lemon');

    combo.highlight(2);
    expect(active(popup)).toBe('Lemon');
  });

  it('scrolls the highlighted option into view, once rendered', async () => {
    vi.useFakeTimers();

    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    const { combo, input } = fruits();

    press(input, 'ArrowUp');
    await vi.advanceTimersByTimeAsync(50);

    expect(scroll.mock.contexts.at(-1)).toHaveProperty('id', combo.state.optionId(4));
    scroll.mockRestore();
  });

  it('a press in the popup keeps the focus in the input', () => {
    const { popup } = fruits();
    const event = new Event('pointerdown', { cancelable: true });

    popup.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('opens only with something to show', () => {
    const { combo, input } = mount({ items: [] as string[] });

    press(input, 'ArrowDown');
    expect(combo.state.open).toBe(false);

    type(input, 'x');
    expect(combo.state.open).toBe(true);
    expect(combo.state.options).toEqual([]);
  });
});

describe('the client API', () => {
  it('subscribe: each new state, until unsubscribed', () => {
    const { combo, input } = fruits();
    const listener = vi.fn();
    const unsubscribe = combo.subscribe(listener);

    press(input, 'ArrowDown');
    expect(listener).toHaveBeenLastCalledWith(combo.state);
    expect(combo.state.open).toBe(true);

    unsubscribe();
    listener.mockClear();
    press(input, 'Escape');
    expect(listener).not.toHaveBeenCalled();
  });

  it('works without render, by subscribe alone', () => {
    const input = document.createElement('input');
    const popup = document.createElement('div');

    document.body.append(input, popup);

    const combo = createCombo({ inputElement: input, popupContainer: popup, items: ['Red', 'Green'] });
    const states: boolean[] = [];

    combo.subscribe((state) => states.push(state.open));
    press(input, 'ArrowDown');

    expect(states).toEqual([true]);
  });

  it('open, close and toggle (a chevron); open puts the focus into the input', () => {
    const { combo, input, popup } = fruits({ selected: [fruitList[1]!] });

    input.blur();
    combo.open();
    expect(document.activeElement).toBe(input);
    expect(combo.state.open).toBe(true);
    expect(active(popup)).toBe('Banana');

    combo.toggle();
    expect(combo.state.open).toBe(false);

    combo.toggle();
    expect(combo.state.open).toBe(true);

    combo.close();
    expect(expanded(input)).toBe('false');
  });

  it('minQueryLength: no options and no load before it', async () => {
    vi.useFakeTimers();

    const queries: string[] = [];
    const { combo, input } = fruits({
      minQueryLength: 2,
      items: (query) => {
        queries.push(query);
        return fruitList.filter((fruit) => fruit.name.toLowerCase().includes(query));
      },
    });

    press(input, 'ArrowDown');
    type(input, 'b');
    await settle();
    expect(queries).toEqual([]);
    expect(combo.state.open).toBe(false);

    type(input, 'bl');
    await settle();
    expect(queries).toEqual(['bl']);
    expect(combo.state.options.map((fruit) => fruit.name)).toEqual(['Blueberry']);
  });

  it('debounce: the wait of a source after typing', async () => {
    vi.useFakeTimers();

    const queries: string[] = [];
    const { input } = fruits({
      debounce: 500,
      items: (query) => {
        queries.push(query);
        return [];
      },
    });

    press(input, 'ArrowDown');
    type(input, 'a');
    await vi.advanceTimersByTimeAsync(400);
    expect(queries).toEqual(['']);

    await vi.advanceTimersByTimeAsync(100);
    expect(queries).toEqual(['', 'a']);
  });
});

describe('the combo', () => {
  it('setSelected changes the selection without onChange', () => {
    const onChange = vi.fn();
    const { combo, input } = fruits({ onChange });

    combo.setSelected([fruitList[4]!]);

    expect(input.value).toBe('Blueberry');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('update changes settings live', () => {
    const { combo, input, chips } = fruits({ selected: [fruitList[0]!] });

    combo.update({ multiple: true });
    expect(input.value).toBe('');
    expect(chipTexts(chips)).toEqual(['Apple']);

    combo.update({ disabled: true });
    expect(input.disabled).toBe(true);

    combo.update({ disabled: false, editable: false });
    expect(input.readOnly).toBe(true);
  });

  it('update with new items refreshes an open popup', () => {
    const { combo, input, popup } = mount({ items: ['Red', 'Green'] });

    press(input, 'ArrowDown');
    combo.update({ items: ['Red', 'Green', 'Blue'] });

    expect(optionTexts(popup)).toEqual(['Red', 'Green', 'Blue']);
    expect(active(popup)).toBe('Red');
  });

  it('destroy gives the elements back as they were', () => {
    const { combo, input, popup } = fruits({ multiple: true, selected: [fruitList[0]!] });

    combo.destroy();

    expect(input.hasAttribute('role')).toBe(false);
    expect(input.hasAttribute('aria-expanded')).toBe(false);
    expect(input.readOnly).toBe(false);
    expect(popup.attributes).toHaveLength(0);
  });
});
