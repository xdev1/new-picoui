import { afterEach, describe, expect, it } from 'vitest';

import { comboPopup } from '../../../../main/components/shared/combo/combo-popup.js';
import { createComboTheme } from '../../../../main/components/shared/combo/combo-theme.js';
import { createCombo } from '../../../../main/components/shared/combo/create-combo.js';
import type { I18nAdapter } from '../../../../main/index.js';

type Fruit = { id: number; name: string; kind: string; soldOut?: boolean };

const FRUITS: readonly Fruit[] = [
  { id: 1, name: 'Apple', kind: 'Pome' },
  { id: 2, name: 'Pear', kind: 'Pome', soldOut: true },
  { id: 3, name: 'Cherry', kind: 'Stone fruit' },
];

afterEach(() => {
  document.body.replaceChildren();
});

function mount(popupConfig: Parameters<typeof comboPopup<Fruit>>[0] = {}) {
  const input = document.createElement('input');
  const popup = document.createElement('div');

  document.body.append(input, popup);
  input.focus();

  const combo = createCombo<Fruit>({
    inputElement: input,
    popupContainer: popup,
    items: FRUITS,
    getValue: (fruit) => fruit.id,
    getLabel: (fruit) => fruit.name,
    getGroup: (fruit) => fruit.kind,
    isDisabled: (fruit) => fruit.soldOut === true,
    render: comboPopup(popupConfig),
  });

  const type = (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
  };

  const options = () => [...popup.querySelectorAll<HTMLElement>('[role="option"]')];
  const status = () => popup.querySelector<HTMLElement>('[role="status"]')!;

  return { combo, input, popup, type, options, status };
}

describe('comboPopup', () => {
  it('renders the listbox with a heading per group, the ids of the combo, and the look\'s class', () => {
    const { combo, popup, options } = mount();

    combo.open();

    const listbox = popup.querySelector('[role="listbox"]')!;
    const groups = [...popup.querySelectorAll('[role="group"]')];

    expect(popup.classList.contains('combo-popup')).toBe(true);
    expect(popup.dataset['theme']).toMatch(/^\d+$/);
    expect(listbox.id).toBe(combo.state.listboxId);
    expect(groups.map((group) => group.querySelector('.combo-popup__group-label')!.textContent)).toEqual([
      'Pome',
      'Stone fruit',
    ]);
    expect(options().map((option) => option.textContent)).toEqual(['Apple', 'Pear', 'Cherry']);
    expect(options().map((option) => option.id)).toEqual([0, 1, 2].map(combo.state.optionId));
    expect(options()[1]!.getAttribute('aria-disabled')).toBe('true');
  });

  it('highlights by pointer and picks by click', () => {
    const { combo, input, options } = mount();

    combo.open();
    options()[2]!.dispatchEvent(new Event('pointermove'));

    expect(combo.state.activeIndex).toBe(2);
    expect(options()[2]!.hasAttribute('data-active')).toBe(true);

    options()[2]!.click();

    expect(combo.state.selected.map((fruit) => fruit.id)).toEqual([3]);
    expect(input.value).toBe('Cherry');
  });

  it('marks the picked options', () => {
    const { combo, options } = mount();

    combo.setSelected([FRUITS[0]!]);
    combo.open();

    expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
  });

  it('renders an option\'s content by renderOption', () => {
    const { combo, options } = mount({ renderOption: (fruit) => `${fruit.name} (${fruit.id})` });

    combo.open();

    expect(options()[0]!.textContent).toBe('Apple (1)');
  });

  it('says "No matches" for typed text without options, else nothing', () => {
    const { combo, type, status } = mount();

    combo.open();

    // One status element for every render: a live region is announced when its text changes.
    const first = status();

    expect(first.hidden).toBe(true);

    type('xyz');

    expect(status()).toBe(first);
    expect(status().textContent).toBe('No matches');
    expect(status().hidden).toBe(false);
  });

  it('takes the texts from the adapter', () => {
    const i18n: I18nAdapter = {
      currentLocale: () => 'de-DE',
      translate: (namespace, key) => namespace === 'ui' && key === 'comboNoMatches' ? 'Keine Treffer' : null,
    };

    const { type, status } = mount({ i18n });

    type('xyz');

    expect(status().textContent).toBe('Keine Treffer');
  });

  it('gives each theme its own number, and the same theme the same', () => {
    const first = mount({ theme: createComboTheme({ selectionMarkColor: 'teal' }) });
    const second = mount({ theme: createComboTheme({ selectionMarkColor: 'teal' }) });
    const third = mount({ theme: createComboTheme({ selectionMarkColor: 'red' }) });

    for (const each of [first, second, third]) {
      each.combo.open();
    }

    expect(first.popup.dataset['theme']).toBe(second.popup.dataset['theme']);
    expect(first.popup.dataset['theme']).not.toBe(third.popup.dataset['theme']);
  });
});
