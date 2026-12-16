import type { ReactElement, ReactNode } from 'react';
import { createElement } from 'react';

export { rowSlot };

/**
 * A React component's content in a slot that is a row of the element (buttons, badges): `content` in a `<span slot>`
 * without a box of its own (`display: contents`), so what is in it are the row's items, with the row's gap between
 * them, like the children of the custom element itself. `null` for no content.
 */
function rowSlot(name: string, content: ReactNode): ReactElement | null {
  return content === undefined
    ? null
    : createElement('span', { slot: name, key: name, style: { display: 'contents' } }, content);
}
