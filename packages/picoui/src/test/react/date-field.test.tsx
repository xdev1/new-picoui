import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DateFieldElement } from '../../main/index.js';
import { DateField } from '../../main/react/index.js';

describe('DateField', () => {
  it('sets the mode before the value, and reports the user\'s changes', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DateField label="Week" selectionMode="week" value="2026-W49" minDate="2026-01-01" onChange={onChange} />,
    );
    const field = container.firstElementChild as DateFieldElement;

    expect(field.localName).toMatch(/^internal-date-field-\d+$/);
    expect(field.selectionMode).toBe('week');
    expect(field.value).toBe('2026-W49');
    expect(field.minDate).toBe('2026-01-01');

    act(() => {
      field.dispatchEvent(new Event('change'));
    });
    expect(onChange).toHaveBeenCalledWith('2026-W49');
  });
});
