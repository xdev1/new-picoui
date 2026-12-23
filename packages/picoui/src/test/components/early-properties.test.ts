import { afterEach, describe, expect, it } from 'vitest';

import {
  AutocompleteFieldElement,
  ComboFieldElement,
  SelectFieldElement,
  TabElement,
  TabPanelElement,
  TabsElement,
  TextFieldElement,
} from '../../main/index.js';

// What an app sets on an element before the browser made it one of its class: a clone of a `<template>`'s content is
// upgraded once it is in the page.

afterEach(() => document.body.replaceChildren());

customElements.define('early-select', class extends SelectFieldElement {});
customElements.define('early-combo', class extends ComboFieldElement {});
customElements.define('early-autocomplete', class extends AutocompleteFieldElement {});
customElements.define('early-tabs', class extends TabsElement {});
customElements.define('early-tab', class extends TabElement {});
customElements.define('early-tab-panel', class extends TabPanelElement {});
customElements.define('early-text', class extends TextFieldElement {});

function cloned<E extends HTMLElement>(markup: string, properties: Partial<E>): E {
  const template = document.createElement('template');

  template.innerHTML = markup;

  // Not `importNode()`, which would upgrade it.
  const content = template.content.cloneNode(true) as DocumentFragment;
  const element = content.firstElementChild as E;

  Object.assign(element, properties);
  document.body.append(content);

  return element;
}

const options = [
  { value: 'a', label: 'Anna' },
  { value: 'b', label: 'Ben' },
];

const shownIn = (field: HTMLElement) => field.shadowRoot!.querySelector('input')!.value;

describe('properties set before the element is upgraded', () => {
  it.each(['early-select', 'early-combo'])('are taken over: the value and the options of <%s>', (tag) => {
    const field = cloned<SelectFieldElement>(`<${tag}></${tag}>`, { value: 'b', options });

    expect(field.value).toBe('b');
    expect(field.values).toEqual(['b']);
    expect(field.options).toEqual(options);
    expect(shownIn(field)).toBe('Ben');
    expect(Object.keys(field)).toEqual([]);

    field.value = 'a';
    expect(shownIn(field)).toBe('Anna');
  });

  it('win over the attribute', () => {
    expect(cloned<SelectFieldElement>('<early-select value="a"></early-select>', { value: 'b' }).value).toBe('b');
  });

  it('are taken over: the selected options of the autocomplete field', () => {
    const field = cloned<AutocompleteFieldElement>('<early-autocomplete></early-autocomplete>', {
      selectedOptions: [options[1]!],
    });

    expect(field.value).toBe('b');
    expect(shownIn(field)).toBe('Ben');
  });

  it('are taken over: the value of the tabs', () => {
    const tabs = cloned<TabsElement>(
      `<early-tabs>
        <early-tab value="a">A</early-tab><early-tab value="b">B</early-tab>
        <early-tab-panel value="a">1</early-tab-panel><early-tab-panel value="b">2</early-tab-panel>
      </early-tabs>`,
      { value: 'b' },
    );

    expect(tabs.value).toBe('b');
    expect(tabs.getAttribute('value')).toBe('b');
  });

  it('are taken over: the default value of a text field', () => {
    const field = cloned<TextFieldElement>('<early-text></early-text>', { defaultValue: 'Anna' });

    expect(field.value).toBe('Anna');
    expect(field.getAttribute('value')).toBe('Anna');
  });
});
