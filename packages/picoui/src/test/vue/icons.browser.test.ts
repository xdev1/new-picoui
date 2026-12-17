import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import type { InjectionKey, VNode } from 'vue';
import { defineComponent, h, inject, onUnmounted, provide, ref } from 'vue';

import type { NavTreeItem } from '../../main/vue/index.js';
import { AppRoot, Cockpit, NavTree } from '../../main/vue/index.js';
import { deepAll } from '../deep-all.js';
import { mount } from './helpers.js';

const companyKey: InjectionKey<string> = Symbol('company');
const onGone = vi.fn();

const Star = defineComponent({
  props: { name: { type: String, default: 'star' } },
  setup(props) {
    const company = inject(companyKey, 'none');

    onUnmounted(onGone);

    return () => h('svg', { class: 'star', 'data-name': props.name, 'data-company': company });
  },
});

const itemsOf = (icon: VNode): NavTreeItem[] => [{ id: 'a', label: 'A', href: '#a', icon }];
const stars = () => deepAll<SVGElement>('.star');

describe('an icon of Vue', () => {
  it('is rendered in the tree of its component, updated in place and unmounted', async () => {
    const name = ref('one');
    const shown = ref(true);

    const Company = defineComponent(() => {
      provide(companyKey, 'Acme');

      return () => shown.value ? h(NavTree, { items: itemsOf(h(Star, { name: name.value })) }) : null;
    });

    mount(() => h(AppRoot, null, { default: () => h(Company) }));
    await vi.waitFor(() => expect(stars()).toHaveLength(1));

    const [star] = stars();

    expect(star!.dataset['company']).toBe('Acme');

    name.value = 'two';
    await vi.waitFor(() => expect(star!.dataset['name']).toBe('two'));

    onGone.mockClear();
    shown.value = false;
    await vi.waitFor(() => expect(onGone).toHaveBeenCalledOnce());
  });

  it('may be at several places, in a reactive list, and without an AppRoot', async () => {
    // Wide enough for the sidebar and the taskbar.
    await page.viewport(1200, 800);

    const items = ref(itemsOf(h(Star)));

    mount(() =>
      h('div', { style: 'height: 30rem' }, [
        h(Cockpit, { headline: 'App', items: items.value as NavTreeItem[], nav: 'side', open: ['a'], active: 'a' }),
      ])
    );

    await vi.waitFor(() => expect(stars().length).toBeGreaterThanOrEqual(2));
  });

  it('may be the headline\'s icon of the nav tree', async () => {
    const warn = vi.spyOn(console, 'warn');

    mount(() => h(AppRoot, null, { default: () => h(NavTree, { headline: 'Boards', headlineIcon: h(Star) }) }));
    await vi.waitFor(() => expect(stars()).toHaveLength(1));

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
