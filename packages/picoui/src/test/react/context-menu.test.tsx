import { render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import type { ContextMenuElement } from '../../main/index.js';
import { ContextMenu } from '../../main/react/index.js';

describe('ContextMenu', () => {
  it('wraps its children in an element of an internal tag, its props as properties', () => {
    const ref = createRef<ContextMenuElement>();
    const items = [{ label: 'Rename' }];
    const { container, rerender } = render(
      <ContextMenu ref={ref} items={items} disabled>
        <p>Area</p>
      </ContextMenu>,
    );
    const menu = container.firstElementChild as ContextMenuElement;

    expect(ref.current).toBe(menu);
    expect(menu.localName).toMatch(/^internal-context-menu-\d+$/);
    expect(menu.innerHTML).toBe('<p>Area</p>');
    expect(menu.items).toBe(items);
    expect(menu.disabled).toBe(true);

    rerender(
      <ContextMenu>
        <p>Area</p>
      </ContextMenu>,
    );

    expect(menu.items).toEqual([]);
    expect(menu.disabled).toBe(false);
  });
});
