import type { IconContent } from 'picoui';
import type { VElement } from 'picoui/internal';
import { Icon, render } from 'picoui/internal';

export { iconNode, iconOf };

/** An icon of the app's, drawn by picoui. `fill`: as large as its place. */
const iconOf = (icon: IconContent, fill = false): VElement => {
  const element = Icon({ icon, class: 'app-kit__own-icon' });

  return { ...element, props: { ...element.props, ...(fill ? { 'data-fill': true } : {}) } };
};

/** The same as a node; in a slot as large as that. */
function iconNode(icon: IconContent, slot = ''): HTMLElement {
  const place = document.createElement('span');

  place.slot = slot;

  if (slot === '') {
    place.style.display = 'contents';
  }

  render(iconOf(icon, slot !== ''), place);

  return place;
}
