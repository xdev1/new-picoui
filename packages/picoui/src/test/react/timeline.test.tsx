import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { TimelineElement, TimelineItemElement } from '../../main/index.js';
import { Timeline, TimelineItem } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('Timeline', () => {
  it('renders its items as the timeline\'s children, each with its props, icon and content', async () => {
    const { container, rerender } = render(
      <Timeline label="History">
        <TimelineItem heading="Order shipped" time="Today" tone="success" icon={<i>✓</i>}>
          Handed to the carrier.
        </TimelineItem>
        <TimelineItem heading="Paid">By card.</TimelineItem>
      </Timeline>,
    );

    await act(settle);

    const timeline = container.firstElementChild as TimelineElement;
    const items = [...timeline.children] as TimelineItemElement[];

    expect(timeline.label).toBe('History');
    expect(items.map((item) => [item.heading, item.time, item.tone])).toEqual([
      ['Order shipped', 'Today', 'success'],
      ['Paid', '', 'neutral'],
    ]);
    expect(items[0]!.querySelector(':scope > [slot="icon"]')!.textContent).toBe('✓');
    expect(items[1]!.querySelector('[slot="icon"]')).toBeNull();
    expect(items[1]!.textContent).toBe('By card.');

    rerender(
      <Timeline>
        <TimelineItem>Only content</TimelineItem>
      </Timeline>,
    );
    await act(settle);

    expect(timeline.label).toBe('');
    expect((timeline.firstElementChild as TimelineItemElement).heading).toBe('');
  });
});
