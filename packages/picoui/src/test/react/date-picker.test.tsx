import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DatePickerElement } from '../../main/index.js';
import { DatePicker } from '../../main/react/index.js';

describe('DatePicker', () => {
  it('sets the mode before the value, and reports the user\'s changes', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker selectionMode="week" value="2026-W49" showWeekNumbers minuteStep={5} onChange={onChange} />,
    );
    const element = container.firstElementChild as DatePickerElement;

    expect(element.localName).toMatch(/^internal-date-picker-\d+$/);
    expect([element.selectionMode, element.value, element.showWeekNumbers, element.minuteStep]).toEqual([
      'week',
      '2026-W49',
      true,
      5,
    ]);

    act(() => {
      element.dispatchEvent(new Event('change'));
    });
    expect(onChange).toHaveBeenCalledWith('2026-W49');
  });

  it('keeps the user\'s value without a value prop, and a prop that goes gets its default', () => {
    const { container, rerender } = render(<DatePicker showWeekNumbers />);
    const element = container.firstElementChild as DatePickerElement;

    element.value = '2026-12-04';
    rerender(<DatePicker />);

    expect(element.value).toBe('2026-12-04');
    expect(element.showWeekNumbers).toBe(false);
  });
});
