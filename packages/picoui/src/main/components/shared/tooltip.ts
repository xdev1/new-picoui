import type { VElement } from './vdom/types.js';
import { h } from './vdom/vdom.js';

export { withTooltip };

// An element of a render with this package's tooltip around it (`tag`: the tooltip element's tag of the component
// that renders); without a text the element alone. The tooltip takes the element's key: it is the child of the list
// then. It has no box, but it is an element: a selector that names the trigger as a child (`>`) no longer finds it.
// Its class `tooltip` is for the component's stylesheet (`.tooltip::part(tooltip)`).
function withTooltip(tag: string, text: string | undefined, trigger: VElement): VElement {
  return text === undefined || text === ''
    ? trigger
    : h(tag, { key: trigger.props?.['key'], class: 'tooltip', text }, trigger);
}
