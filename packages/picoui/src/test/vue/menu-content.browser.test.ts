import { describe, expect, it, vi } from 'vitest';
import type { InjectionKey } from 'vue';
import { defineComponent, h, inject, nextTick, provide, ref } from 'vue';

import { MenuButton } from '../../main/vue/index.js';
import { deepAll } from '../deep-all.js';
import { mount } from './helpers.js';

const companyKey: InjectionKey<string> = Symbol('company');
const Mail = defineComponent(() => {
  const company = inject(companyKey, 'none');

  return () => h('span', { class: 'line', 'data-company': company }, 'Ada');
});

describe('the content of a menu item in Vue', () => {
  it('is in the app\'s DOM, with what is provided around the component, and stays when the button\'s text changes', async () => {
    const text = ref('Menu');

    const Company = defineComponent(() => {
      provide(companyKey, 'Acme');

      return () => h(MenuButton, { items: [{ label: 'Ada', content: h(Mail) }] }, { default: () => text.value });
    });

    const button = mount(() => h(Company));

    await vi.waitFor(() => expect(deepAll('[role="menuitem"]')).toHaveLength(1));
    button.shadowRoot!.querySelector<HTMLElement>('[aria-haspopup="menu"]')!.click();
    await vi.waitFor(() => expect(deepAll('.line')).toHaveLength(1));

    const [line] = deepAll('.line');

    expect(line!.dataset['company']).toBe('Acme');
    expect(line!.getRootNode()).toBe(document);
    expect(line!.getBoundingClientRect().width).toBeGreaterThan(0);

    text.value = 'Another text';
    await nextTick();
    await vi.waitFor(() => expect(button.textContent).toContain('Another text'));

    expect(deepAll('.line')).toEqual([line]);
  });
});
