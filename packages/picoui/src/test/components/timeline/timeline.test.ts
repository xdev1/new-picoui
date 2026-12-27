import { afterEach, describe, expect, it, vi } from 'vitest';

import { TimelineElement, TimelineItemElement } from '../../../main/index.js';

customElements.define('plain-timeline', class extends TimelineElement {});
customElements.define('plain-timeline-item', class extends TimelineItemElement {});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

// The elements with their internals, which only they have, in the document's order.
function mount(html: string): { timeline: TimelineElement; items: TimelineItemElement[]; roles: (string | null)[] } {
  const attach = vi.spyOn(HTMLElement.prototype, 'attachInternals');

  document.body.innerHTML = html;

  return {
    timeline: document.querySelector('plain-timeline') as TimelineElement,
    items: [...document.querySelectorAll<TimelineItemElement>('plain-timeline-item')],
    roles: attach.mock.results.map((result) => (result.value as ElementInternals).role),
  };
}

const partOf = (item: Element, part: string) => item.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`);

const isWide = (item: Element) => item.shadowRoot!.querySelector('.item')!.hasAttribute('data-wide');

describe('TimelineElement and TimelineItemElement', () => {
  it('are a list of items for assistive tech, the list named by its label', () => {
    const attach = vi.spyOn(HTMLElement.prototype, 'attachInternals');

    document.body.innerHTML = `
      <plain-timeline label="History">
        <plain-timeline-item heading="Created"></plain-timeline-item>
      </plain-timeline>
    `;

    const timeline = document.querySelector('plain-timeline') as TimelineElement;
    const [list, item] = attach.mock.results.map((result) => result.value as ElementInternals);

    expect(partOf(timeline, 'timeline')).not.toBeNull();
    expect([list!.role, list!.ariaLabel, item!.role]).toEqual(['list', 'History', 'listitem']);

    timeline.label = '';

    expect(partOf(timeline, 'timeline')).not.toBeNull();
    expect(list!.ariaLabel).toBeNull();
  });

  it('shows an item\'s heading and time, each only when given, and its content', () => {
    const { items } = mount(`
      <plain-timeline>
        <plain-timeline-item heading="Order shipped" time="Today, 2:30 PM">Handed to the carrier.</plain-timeline-item>
        <plain-timeline-item>Only content</plain-timeline-item>
      </plain-timeline>
    `);
    const [first, second] = items as [TimelineItemElement, TimelineItemElement];

    expect(partOf(first, 'heading')!.textContent).toBe('Order shipped');
    expect(partOf(first, 'time')!.textContent).toBe('Today, 2:30 PM');
    expect(partOf(first, 'body')!.querySelector('slot')).not.toBeNull();
    expect([partOf(second, 'heading'), partOf(second, 'time')]).toEqual([null, null]);

    second.heading = 'Paid';

    expect(partOf(second, 'heading')!.textContent).toBe('Paid');
    expect(partOf(second, 'time')).toBeNull();
    expect(second.getAttribute('heading')).toBe('Paid');
  });

  it('has a marker in its tone; an invalid attribute is the default, an invalid property throws', () => {
    const { items } = mount(`
      <plain-timeline>
        <plain-timeline-item heading="Failed" tone="danger"></plain-timeline-item>
        <plain-timeline-item heading="Odd" tone="pink"></plain-timeline-item>
      </plain-timeline>
    `);
    const [first, second] = items as [TimelineItemElement, TimelineItemElement];

    expect(partOf(first, 'marker')!.dataset.tone).toBe('danger');
    expect(partOf(first, 'marker')!.getAttribute('aria-hidden')).toBe('true');
    expect([second.tone, partOf(second, 'marker')!.dataset.tone]).toEqual(['neutral', 'neutral']);
    expect(() => (second.tone = 'pink' as never)).toThrow(RangeError);
  });

  it('gives every item the larger marker\'s room once one of them has an icon', async () => {
    const { timeline, items } = mount(`
      <plain-timeline>
        <plain-timeline-item heading="Created"></plain-timeline-item>
        <plain-timeline-item heading="Paid"></plain-timeline-item>
      </plain-timeline>
    `);
    const [first, second] = items as [TimelineItemElement, TimelineItemElement];

    expect([isWide(first), isWide(second)]).toEqual([false, false]);

    const icon = document.createElement('span');

    icon.slot = 'icon';
    second.append(icon);
    await vi.waitFor(() => expect([isWide(first), isWide(second)]).toEqual([true, true]));

    expect(partOf(first, 'marker')!.hasAttribute('data-icon')).toBe(false);
    expect(partOf(second, 'marker')!.hasAttribute('data-icon')).toBe(true);

    second.remove();
    await vi.waitFor(() => expect(isWide(first)).toBe(false));

    expect(timeline.children).toHaveLength(1);
  });

  it('goes by its own icon outside a timeline', () => {
    const { items } = mount('<plain-timeline-item heading="Alone"><i slot="icon"></i></plain-timeline-item>');

    expect(isWide(items[0]!)).toBe(true);
  });
});
