import { describe, expect, it } from 'vitest';
import { h, nextTick, ref, Teleport } from 'vue';

import type { I18nAdapter, NumberFieldElement } from '../../main/index.js';
import { AppRoot, NumberField } from '../../main/vue/index.js';
import { mount } from './helpers.js';

// Whose adapter and theme a component's element has: those of the `AppRoot` around it in Vue's tree.

const german: I18nAdapter = { currentLocale: () => 'de-DE', translate: () => null };
const french: I18nAdapter = { currentLocale: () => 'fr-FR', translate: () => null };

const shown = (id: string) =>
  (document.getElementById(id) as NumberFieldElement).shadowRoot!.querySelector('input')!.value;

describe('AppRoot and Vue\'s tree', () => {
  it('a component in a <Teleport> has the AppRoot around it in Vue\'s tree, not the outermost one', async () => {
    const inner = ref<I18nAdapter>(french);
    const open = ref(false);

    mount(() =>
      h(AppRoot, { i18n: german }, () => [
        h(AppRoot, { i18n: inner.value }, () => [
          h(Teleport, { to: 'body' }, [h(NumberField, { id: 'portal', modelValue: 1234.5 })]),
          open.value ? h(Teleport, { to: 'body' }, [h(NumberField, { id: 'late', modelValue: 1234.5 })]) : null,
        ]),
        h(Teleport, { to: 'body' }, [h(NumberField, { id: 'outer', modelValue: 1234.5 })]),
      ])
    );

    expect(document.getElementById('portal')!.parentElement).toBe(document.body);
    expect(shown('portal')).toBe('1\u202f234,5');
    expect(shown('outer')).toBe('1.234,5');

    // Mounted later, and following its provider.
    open.value = true;
    await nextTick();
    expect(shown('late')).toBe('1\u202f234,5');

    inner.value = german;
    await nextTick();
    expect([shown('portal'), shown('late')]).toEqual(['1.234,5', '1.234,5']);
  });

  it('without an AppRoot in Vue\'s tree a component outside every provider has none', () => {
    mount(() => h('div', [h(Teleport, { to: 'body' }, [h(NumberField, { id: 'alone', modelValue: 1234.5 })])]));

    expect(shown('alone')).toBe('1,234.5');
  });
});
