import type { ReactNode } from 'react';
import { createElement, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import { addContentRenderer } from '../components/shared/app-content.js';
import { assignRef } from './assign-ref.js';
import type { HostProps } from './host-props.js';
import { useHostProps } from './host-props.js';
import { reactRenderer, usePlacePortals } from './place-portals.js';

export { setChanged, useUiElement };

addContentRenderer(reactRenderer);

type UiElementOptions<E> = {
  // The props that become properties of the element, each with its value for "not set", set in this order.
  properties?: Readonly<Record<string, unknown>>;
  // What the table cannot say, after its properties: a value only when given, one property before another.
  sync?: (element: E) => void;
  // The element's events (the same names on every render); the listener of the last render is called. Only its own,
  // not those that bubble from its content (a field's `change` in a tab's panel); except `focusout`: the focus left
  // the element or its content.
  events?: Readonly<Record<string, (element: E, event: Event) => void>>;
  // More props of the element, set by React (a `value` that is always given).
  hostProps?: object;
  // What the server renders (it has no custom elements); nothing by default.
  server?: ReactNode;
};

/**
 * What every component of an element does: the element under its internal tag (`tagOf`, registered on the first
 * render on the client), the app's `ref`, the props of every HTML element (`title`, `data-*`, `onKeyDown`: see
 * `useHostProps`; so a component takes its own callbacks out of the props it gives), and its own props as properties,
 * only those that changed. Returns the function that renders the element around the given children.
 */
function useUiElement<E extends HTMLElement>(
  tagOf: () => string,
  props: HostProps<E>,
  options: UiElementOptions<E> = {},
): (...children: ReactNode[]) => ReactNode {
  const { ref } = props;
  // The element, there from the first commit on: React gives it before this component's first effects run, so they
  // (and the app's, which run after them) have it, with no second render.
  const current = useRef<E | null>(null);

  const setElement = useCallback((element: E | null) => {
    current.current = element;
  }, []);

  const places = usePlacePortals<E>(setElement);
  const latest = useRef(options);

  useLayoutEffect(() => {
    latest.current = options;
  });

  useLayoutEffect(() => {
    const element = current.current;

    if (element === null) {
      return;
    }

    const given = props as Readonly<Record<string, unknown>>;

    for (const [property, unset] of Object.entries(options.properties ?? {})) {
      const next = given[property] ?? unset;

      if (Reflect.get(element, property) !== next) {
        Reflect.set(element, property, next);
      }
    }

    options.sync?.(element);
  });

  useEffect(() => {
    const element = current.current;

    if (element === null) {
      return;
    }

    const listeners = Object.keys(latest.current.events ?? {}).map((name) => {
      const listener = (event: Event) => {
        if (event.target === element || name === 'focusout') {
          latest.current.events?.[name]?.(element, event);
        }
      };

      element.addEventListener(name, listener);

      return () => element.removeEventListener(name, listener);
    });

    return () => listeners.forEach((remove) => remove());
  }, []);

  useLayoutEffect(() => (current.current === null ? undefined : assignRef(ref, current.current)), [ref]);

  // After the properties: a disabled field takes no focus.
  const hostProps = useHostProps(props, current);

  return (...children) =>
    typeof customElements === 'undefined'
      ? (options.server ?? null)
      : createElement(
        tagOf(),
        { ...hostProps, ...options.hostProps, ref: places.ref },
        ...children,
        places.content,
      );
}

// Sets a property only where it changed.
function setChanged<E extends object, K extends keyof E>(element: E, property: K, value: E[K]): void {
  if (element[property] !== value) {
    element[property] = value;
  }
}
