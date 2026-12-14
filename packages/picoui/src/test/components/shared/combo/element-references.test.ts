import { afterEach, describe, expect, it } from 'vitest';

import type { ComboState } from '../../../../main/components/shared/combo/types.js';

// jsdom has no ARIA element references (the browsers do): plain properties stand in, defined before the combo's
// module is loaded (it checks for them once).
for (const name of ['ariaActiveDescendantElement', 'ariaControlsElements']) {
  const values = new WeakMap<Element, unknown>();

  Object.defineProperty(Element.prototype, name, {
    configurable: true,
    get(this: Element) {
      return values.get(this) ?? null;
    },
    set(this: Element, value: unknown) {
      values.set(this, value);
    },
  });
}

const { createCombo } = await import('../../../../main/components/shared/combo/create-combo.js');

afterEach(() => {
  document.body.replaceChildren();
});

describe('ARIA by element reference', () => {
  it('links an input inside a shadow root to the options in the page', () => {
    const host = document.createElement('div');
    const input = document.createElement('input');
    const popup = document.createElement('div');

    host.attachShadow({ mode: 'open' }).append(input);
    document.body.append(host, popup);

    const render = (state: ComboState<string>) => {
      const listbox = document.createElement('div');

      listbox.id = state.listboxId;
      listbox.append(
        ...state.options.map((option, index) => {
          const element = document.createElement('div');

          element.id = state.optionId(index);
          element.textContent = option;

          return element;
        }),
      );

      popup.replaceChildren(listbox);
    };

    const combo = createCombo({ inputElement: input, popupContainer: popup, items: ['Red', 'Green'], render });

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }));

    expect(input.ariaControlsElements).toEqual([popup.firstElementChild]);
    expect(input.ariaActiveDescendantElement?.textContent).toBe('Green');
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);

    combo.destroy();
    expect(input.ariaActiveDescendantElement).toBeNull();
    expect(input.ariaControlsElements).toBeNull();
  });
});
