import type { CSSProperties, ReactNode, Ref } from 'react';
import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { assignRef } from './assign-ref.js';

export type { HostProps };
export { setChanged, useUiElement };

// The props every component hands its element as they are.
type HostProps<E> = {
  ref?: Ref<E> | undefined;
  id?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  lang?: string | undefined;
};

type UiElementOptions<E> = {
  // The props that become properties of the element, each with its value for "not set", set in this order.
  properties?: Readonly<Record<string, unknown>>;
  // What the table cannot say, after its properties: a value only when given, one property before another.
  sync?: (element: E) => void;
  // The element's events (the same names on every render); the listener of the last render is called. Only its own,
  // not those that bubble from its content (a field's `change` in a tab's panel); except `focusout`: the focus left
  // the element or its content.
  events?: Readonly<Record<string, (element: E, event: Event) => void>>;
  // More props of the element, set by React (`onClick`, a `value` that is always given).
  hostProps?: object;
  // What the server renders (it has no custom elements); nothing by default.
  server?: ReactNode;
};

/**
 * What every component of an element does: the element under its internal tag (`tagOf`, registered on the first
 * render on the client), the app's `ref`, and the props as
 * properties, only those that changed. Returns the function that renders the element around the given children.
 */
function useUiElement<E extends HTMLElement>(
  tagOf: () => string,
  props: HostProps<E>,
  options: UiElementOptions<E> = {},
): (...children: ReactNode[]) => ReactNode {
  const { ref, id, className, style, lang } = props;
  const [element, setElement] = useState<E | null>(null);
  const latest = useRef(options);

  useLayoutEffect(() => {
    latest.current = options;
  });

  useLayoutEffect(() => {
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
  }, [element]);

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  return (...children) =>
    typeof customElements === 'undefined'
      ? (options.server ?? null)
      : createElement(tagOf(), { ref: setElement, id, className, style, lang, ...options.hostProps }, ...children);
}

// Sets a property only where it changed.
function setChanged<E extends object, K extends keyof E>(element: E, property: K, value: E[K]): void {
  if (element[property] !== value) {
    element[property] = value;
  }
}
