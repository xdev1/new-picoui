import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { MenuButtonElement, MenuEntry } from '../../main/index.js';
import { MenuButton } from '../../main/react/index.js';

const items: readonly MenuEntry[] = [{ label: 'Edit' }];

describe('MenuButton', () => {
  it('sets its props as the element\'s properties, a prop that goes back to its default', () => {
    const { container, rerender } = render(
      <MenuButton variant="primary" placement="top-end" items={items}>Actions</MenuButton>,
    );
    const element = container.firstElementChild as MenuButtonElement;

    expect(element.localName).toMatch(/^internal-menu-button-\d+$/);
    expect([element.variant, element.placement, element.items, element.textContent]).toEqual([
      'primary',
      'top-end',
      items,
      'Actions',
    ]);

    rerender(<MenuButton>Actions</MenuButton>);
    expect([element.variant, element.placement, element.items]).toEqual(['secondary', 'bottom-start', []]);
  });

  it('leaves out the chevron with `chevronless`, and names an icon-only button by `aria-label`', () => {
    const { container, rerender } = render(
      <MenuButton chevronless aria-label="More actions" items={items}>⋯</MenuButton>,
    );
    const element = container.firstElementChild as MenuButtonElement;

    expect(element.chevronless).toBe(true);
    expect(element.hasAttribute('chevronless')).toBe(true);
    expect(element.shadowRoot!.querySelector('button')!.getAttribute('aria-label')).toBe('More actions');

    rerender(<MenuButton aria-label="More actions" items={items}>⋯</MenuButton>);
    expect(element.chevronless).toBe(false);
  });
});
