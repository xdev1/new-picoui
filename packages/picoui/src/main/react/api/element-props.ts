import type { HTMLAttributes, Ref } from 'react';

export type { ElementProps, HtmlProps };

// What a component of an element cannot take: its content and its start value are props of its own,
// where it has them, and the browser knows the others only on elements of its own (`popoverTarget`:
// on a `<button>`).
type UnusableProp =
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'defaultChecked'
  | 'defaultValue'
  | 'is'
  | 'popoverTarget'
  | 'popoverTargetAction'
  | 'suppressContentEditableWarning';

/** The props every HTML element has in React: its attributes (also `aria-*`) and its events. */
type HtmlProps<E> = Omit<HTMLAttributes<E>, UnusableProp>;

// The own props as an app passes them on: an optional one may also be given as `undefined`, which
// is "not set" like leaving it out (`onNavigate={props.onNavigate}`).
type PassedOn<Own> = {
  [K in keyof Own]: Own[K] | (Record<never, never> extends Pick<Own, K> ? undefined : never);
};

/**
 * The props of a component of the element `E`: its own, `ref`, and those of every HTML element,
 * which go to the element; one of its own wins over the HTML element's of the same name.
 */
type ElementProps<E, Own> =
  & PassedOn<Own>
  & PassedOn<{ ref?: Ref<E> }>
  & Omit<HtmlProps<E>, keyof Own>;
