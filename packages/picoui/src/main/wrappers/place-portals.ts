import type { ContentRenderer, MountedContent } from '../components/shared/app-content.js';

export type { PlaceEntry, PlacePortals };
export { createPlacePortals, createPlaceRenderer };

// A framework's content inside an element's shadow root (an item's icon, a menu item's content): its container is a
// child of the element the app made (see `app-content.ts`), and that element's component renders the content into it (React's
// portal, Vue's `<Teleport>`): so everything around the component reaches it. `C`: what the framework renders.

type PlaceEntry<C> = { id: number; container: HTMLElement; content: C };

type PlacePortals<C> = {
  add(container: HTMLElement, content: C): { update(content: C): void; unmount(): void };
  subscribe(listener: () => void): () => void;
  snapshot(): readonly PlaceEntry<C>[];
};

function createPlacePortals<C>(): PlacePortals<C> {
  const places = new Map<number, PlaceEntry<C>>();
  const listeners = new Set<() => void>();
  // Replaced, never changed: the frameworks compare the snapshots by identity.
  let entries: readonly PlaceEntry<C>[] = [];
  let ids = 0;
  let pending = false;

  // All changes of a tick are one, before the browser paints: a table adds an icon per row.
  const publish = (): void => {
    if (!pending) {
      pending = true;

      queueMicrotask(() => {
        pending = false;
        entries = [...places.values()];
        listeners.forEach((listener) => listener());
      });
    }
  };

  return {
    add(container, content) {
      const id = ++ids;

      const set = (next: C): void => {
        if (places.get(id)?.content !== next) {
          places.set(id, { id, container, content: next });
          publish();
        }
      };

      set(content);

      return {
        update: set,
        unmount() {
          places.delete(id);
          publish();
        },
      };
    },
    subscribe(listener) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    snapshot: () => entries,
  };
}

type PlaceRenderer<C> = ContentRenderer & {
  // The portals of a component, by its element: before the element is in the document.
  register(element: Element, portals: PlacePortals<C>): void;
};

type PlaceRendererConfig<C> = {
  matches(content: unknown): content is C;
  // Renders what is in an element no component made (`<ui-nav-tree>` itself), in a root of its own; called once.
  renderOutside(portals: PlacePortals<C>): void;
};

function createPlaceRenderer<C>({ matches, renderOutside }: PlaceRendererConfig<C>): PlaceRenderer<C> {
  const components = new WeakMap<Node, PlacePortals<C>>();
  let outside: PlacePortals<C> | undefined;

  const portalsOutside = (): PlacePortals<C> => {
    if (outside === undefined) {
      outside = createPlacePortals();
      renderOutside(outside);
    }

    return outside;
  };

  return {
    matches,
    mount: (container, content) =>
      (components.get(container.parentNode!) ?? portalsOutside()).add(container, content as C) as MountedContent,
    register: (element, portals) => void components.set(element, portals),
  };
}
