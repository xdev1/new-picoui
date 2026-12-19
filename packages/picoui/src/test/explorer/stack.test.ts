import { afterEach, describe, expect, it, vi } from 'vitest';

import { chooseStack, currentStack, onStackChange, stackOf } from '../../explorer/stack.js';

describe('the explorer\'s stack', () => {
  afterEach(() => chooseStack('vanilla'));

  it('is the custom elements without a query, React and Vue in the query, and tells its listeners', () => {
    const listener = vi.fn();
    const unsubscribe = onStackChange(listener);

    expect(currentStack()).toBe('vanilla');

    chooseStack('react');
    expect(currentStack()).toBe('react');
    expect(new URLSearchParams(location.search).get('stack')).toBe('react');
    expect(listener).toHaveBeenCalledTimes(1);

    chooseStack('react');
    expect(listener).toHaveBeenCalledTimes(1);

    chooseStack('vanilla');
    expect(new URLSearchParams(location.search).has('stack')).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    chooseStack('vue');
    expect(new URLSearchParams(location.search).get('stack')).toBe('vue');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('is named by a text, the custom elements for an unknown one', () => {
    expect(['vue', 'react', 'vanilla', 'svelte', null].map(stackOf)).toEqual([
      'vue',
      'react',
      'vanilla',
      'vanilla',
      'vanilla',
    ]);
  });
});
