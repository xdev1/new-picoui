import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { SparklineElement } from '../../main/index.js';
import { Sparkline } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const propsOf = ({ values, appearance, curve, tone, label }: SparklineElement) => [
  values,
  appearance,
  curve,
  tone,
  label,
];

describe('Sparkline', () => {
  it('sets the element\'s properties, their defaults without them', async () => {
    const { container, rerender } = render(
      <Sparkline values={[3, 5, 4]} appearance="gradient" curve="smooth" tone="success" label="Revenue, rising" />,
    );

    await act(settle);

    const sparkline = container.firstElementChild as SparklineElement;

    expect(propsOf(sparkline)).toEqual([[3, 5, 4], 'gradient', 'smooth', 'success', 'Revenue, rising']);
    expect(sparkline.shadowRoot!.querySelector('[part="line"]')).not.toBeNull();

    rerender(<Sparkline className="trend" />);
    await act(settle);

    expect(propsOf(sparkline)).toEqual([[], 'line', 'linear', 'info', '']);
    expect(sparkline.getAttribute('class')).toBe('trend');
  });
});
