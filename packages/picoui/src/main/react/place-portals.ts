import type { ReactElement, ReactNode } from 'react';
import { createElement, isValidElement, useCallback, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

import type { PlaceEntry, PlacePortals } from '../wrappers/place-portals.js';
import { createPlacePortals, createPlaceRenderer } from '../wrappers/place-portals.js';

export { reactRenderer, usePlacePortals };

declare module '../api/common/icon.js' {
  interface IconTypes {
    /** A React element, e.g. `<IconUsers />`. */
    react: ReactElement;
  }
}

declare module '../api/common/content.js' {
  interface ContentTypes {
    /** A React element, e.g. `<UserLine user={user} />`. */
    react: ReactElement;
  }
}

const noEntries: readonly PlaceEntry<ReactElement>[] = [];

// What is in the places of an element: a component of its own, so it does not render the element's component again.
// Always a child of that element, also without any content: a text as its only child React would replace with all the
// element's children, the containers too.
function PlacePortalsContent({ portals }: { portals: PlacePortals<ReactElement> }): ReactNode {
  const entries = useSyncExternalStore(portals.subscribe, portals.snapshot, () => noEntries);

  return entries.map(({ id, container, content }) => createPortal(content, container, String(id)));
}

/** Renders React's content; what renders an element adds it (a bundler would drop an import for its effect only). */
const reactRenderer = createPlaceRenderer<ReactElement>({
  matches: (content) => isValidElement(content),
  renderOutside: (portals) =>
    createRoot(document.createElement('div')).render(createElement(PlacePortalsContent, { portals })),
});

/**
 * What a component of an element does for the content in its places: `ref` for the element, around the component's
 * own, and `content`, the last child of the element.
 */
function usePlacePortals<E extends Element>(
  setElement: (element: E | null) => void,
): { ref: (element: E | null) => void; content: ReactNode } {
  const [portals] = useState(createPlacePortals<ReactElement>);

  const ref = useCallback((element: E | null) => {
    if (element !== null) {
      reactRenderer.register(element, portals);
    }

    setElement(element);
  }, [portals, setElement]);

  return { ref, content: createElement(PlacePortalsContent, { key: 'places', portals }) };
}
