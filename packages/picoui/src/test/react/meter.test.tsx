import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { MeterElement } from '../../main/index.js';
import { Meter } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const propsOf = ({ value, max, label, valueText, tone, color }: MeterElement) => [
  value,
  max,
  label,
  valueText,
  tone,
  color,
];

describe('Meter', () => {
  it('sets the element\'s properties, their defaults without them', async () => {
    const { container, rerender } = render(
      <Meter label="Budget" value={23} max={20} valueText="23 of 20 h" tone="danger" color="red" />,
    );

    await act(settle);

    const meter = container.firstElementChild as MeterElement;

    expect(propsOf(meter)).toEqual([23, 20, 'Budget', '23 of 20 h', 'danger', 'red']);

    rerender(<Meter aria-label="Budget" />);
    await act(settle);

    expect(propsOf(meter)).toEqual([0, 100, '', '', 'info', '']);
    expect(meter.getAttribute('aria-label')).toBe('Budget');
  });
});
