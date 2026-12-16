import { afterEach, describe, expect, it, vi } from 'vitest';

import { chooseStack, currentStack, onStackChange } from '../../demo/stack.js';

describe('the demo\'s stack', () => {
  afterEach(() => chooseStack('vanilla'));

  it('is the custom elements without a query, React in the query, and tells its listeners', () => {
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
    chooseStack('react');
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
