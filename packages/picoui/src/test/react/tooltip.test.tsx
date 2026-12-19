import { render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import type { TooltipElement } from '../../main/index.js';
import { Tooltip } from '../../main/react/index.js';

describe('Tooltip', () => {
  it('wraps its children in an element of an internal tag, its text as a property', () => {
    const ref = createRef<TooltipElement>();
    const { container, rerender } = render(
      <Tooltip ref={ref} text="Delete">
        <button type="button">X</button>
      </Tooltip>,
    );
    const tooltip = container.firstElementChild as TooltipElement;

    expect(ref.current).toBe(tooltip);
    expect(tooltip.localName).toMatch(/^internal-tooltip-\d+$/);
    expect(tooltip.firstElementChild!.textContent).toBe('X');
    expect(tooltip.text).toBe('Delete');

    rerender(
      <Tooltip>
        <button type="button">X</button>
      </Tooltip>,
    );

    expect(tooltip.text).toBe('');
  });
});
