import type { ReactNode } from 'react';
import {
  Children,
  createElement,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';

import { addContentRenderer } from '../components/shared/app-content.js';
import { DEFER_HYDRATION, declarationOf, serverMarkupOf } from '../components/shared/component.js';
import { createUiTheme } from '../themes/index.js';
import { assignRef } from './assign-ref.js';
import type { HostProps } from './host-props.js';
import { useHostProps } from './host-props.js';
import { reactRenderer, usePlacePortals } from './place-portals.js';
import { ServerUiConfigContext, useProviderAssignment } from './ui-config-context.js';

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
  // What a server renders (it has no custom elements) of an element without a view; nothing by default.
  server?: ReactNode;
  // The element's class: a server renders the element with its shadow root as markup, where the class has a view.
  type?: abstract new() => E;
  // The values of the element's props that the component's props do not have as they are (the items it makes of
  // its own), for the view a server renders.
  viewProps?: Readonly<Record<string, unknown>>;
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

  const assignProvider = useProviderAssignment();

  const setElement = useCallback((element: E | null) => {
    current.current = element;
    assignProvider(element);
  }, [assignProvider]);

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

    // An element of a server's markup has its properties now, and takes the markup over.
    element.removeAttribute(DEFER_HYDRATION);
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

  const served = useContext(ServerUiConfigContext);

  return (...children) => {
    // What a server's markup has more than the browser's render (the props as attributes) is no mismatch.
    const host = { ...hostProps, ...options.hostProps, suppressHydrationWarning: true };

    if (typeof customElements !== 'undefined') {
      return createElement(tagOf(), { ...host, ref: places.ref }, ...children, places.content);
    }

    const markup = options.type === undefined ? undefined : serverMarkupOf(
      options.type,
      { ...props, ...options.viewProps },
      { theme: served.theme ?? createUiTheme(), i18n: served.i18n, slots: slotsOf(children) },
    );

    if (options.type === undefined || markup === undefined) {
      return options.server ?? null;
    }

    // The shadow root as the browser's parser makes it, before any script: gone from the element's children then,
    // so the browser's render has no template.
    const template = createElement('template', {
      key: 'shadow-root',
      shadowrootmode: 'open',
      shadowrootdelegatesfocus: markup.delegatesFocus ? '' : undefined,
      dangerouslySetInnerHTML: { __html: markup.html },
    });

    return createElement(
      tagOf(),
      // The element waits for its properties, which the component sets in the browser (below).
      { ...host, ...attributesOf(options.type, props as Readonly<Record<string, unknown>>), [DEFER_HYDRATION]: '' },
      template,
      ...children,
      places.content,
    );
  };
}

// The names of the slots the children fill: a child's `slot`, `''` (the default slot) for one without.
function slotsOf(children: readonly ReactNode[]): ReadonlySet<string> {
  const slots = new Set<string>();

  for (const child of Children.toArray(children)) {
    const slot = isValidElement<{ slot?: unknown }>(child) ? child.props.slot : undefined;

    slots.add(typeof slot === 'string' ? slot : '');
  }

  return slots;
}

// The props that have an attribute, as the element itself would write them: what its styles and its first render in
// the browser read, before the component sets its properties.
function attributesOf(
  type: abstract new() => object,
  props: Readonly<Record<string, unknown>>,
): Record<string, string> {
  const attributes: Record<string, string> = {};

  for (const prop of declarationOf(type)?.props ?? []) {
    const value = props[prop.name];

    if (prop.attribute === undefined || value == null || value === false || value === prop.default) {
      continue;
    }

    if (
      typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))
    ) {
      attributes[prop.attribute] = value === true ? '' : String(value);
    }
  }

  return attributes;
}

// Sets a property only where it changed.
function setChanged<E extends object, K extends keyof E>(element: E, property: K, value: E[K]): void {
  if (element[property] !== value) {
    element[property] = value;
  }
}
