import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { TimelineElement, TimelineItemElement } from '../index.js';
import type { TimelineItemProps, TimelineProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Timeline, TimelineItem };

// The props that become properties of the elements, with the value for "not set".
const propertyDefaults = constant({ label: '' } as const satisfies Partial<Record<keyof TimelineElement, unknown>>);

const itemPropertyDefaults = constant(
  {
    heading: '',
    time: '',
    tone: 'neutral',
  } as const satisfies Partial<Record<keyof TimelineItemElement, unknown>>,
);

const tagOf = createRegistry('timeline', () => class extends TimelineElement {});
const itemTagOf = createRegistry('timeline-item', () => class extends TimelineItemElement {});

/**
 * The React component of the timeline (`TimelineElement`): what happened, entry by entry, its children
 * `TimelineItem`s. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-timeline-1`, …); on the server it renders only its children.
 */
function Timeline(props: TimelineProps): ReactNode {
  const render = useUiElement<TimelineElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the entries without their timeline.
    server: props.children,
  });

  return render(props.children);
}

/**
 * An entry of a `Timeline` (`TimelineItemElement`): its `heading`, its `time`, its marker's `tone` and `icon`
 * and, as its children, its content. On the server it renders only its children.
 */
function TimelineItem(props: TimelineItemProps): ReactNode {
  const { icon, children } = props;
  const render = useUiElement<TimelineItemElement>(itemTagOf, props, {
    properties: itemPropertyDefaults,
    server: children,
  });

  return render(icon == null || icon === false ? null : <span slot="icon">{icon}</span>, children);
}
