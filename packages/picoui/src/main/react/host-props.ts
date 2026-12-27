import type { RefObject } from 'react';
import { useLayoutEffect } from 'react';

import type { ElementProps, HtmlProps } from './api/element-props.js';

export type { HostProps };
export { htmlAttributes, useHostProps };

// The props a component hands its element as they are: its own callbacks are not among them.
type HostProps<E> = ElementProps<E, object>;

// The names of the attributes every HTML element has in React, besides `aria-*`, `data-*` and what is below.
const htmlAttributes = [
  'about',
  'accessKey',
  'autoCapitalize',
  'autoCorrect',
  'autoSave',
  'className',
  'color',
  'content',
  'contentEditable',
  'contextMenu',
  'datatype',
  'dir',
  'draggable',
  'enterKeyHint',
  'exportparts',
  'hidden',
  'id',
  'inert',
  'inlist',
  'inputMode',
  'itemID',
  'itemProp',
  'itemRef',
  'itemScope',
  'itemType',
  'lang',
  'nonce',
  'part',
  'popover',
  'prefix',
  'property',
  'radioGroup',
  'rel',
  'resource',
  'results',
  'rev',
  'role',
  'security',
  'slot',
  'spellCheck',
  'tabIndex',
  'title',
  'translate',
  'typeof',
  'unselectable',
  'vocab',
] as const satisfies readonly (keyof HtmlProps<HTMLElement>)[];

const attributeNames: ReadonlySet<string> = new Set(htmlAttributes);

// Attributes whose `false` is a value, like that of `aria-*` and `data-*`; a `false` of any other is no attribute.
const enumeratedNames: ReadonlySet<string> = new Set(['contentEditable', 'draggable', 'spellCheck']);

/**
 * Of a component's props those of every HTML element, as React sets them on its custom element: the attributes, `style`
 * and the events. What is neither is a prop of the component's own. `autoFocus` focuses the element once it is there, as
 * React does for an `<input>`, and gives it the attribute `autofocus`: what focuses later by that attribute (a dialog
 * that opens, this package's too) finds it.
 */
function useHostProps<E extends HTMLElement>(
  props: HostProps<E>,
  current: RefObject<E | null>,
): Record<string, unknown> {
  const { autoFocus = false } = props;

  useLayoutEffect(() => {
    const element = current.current;

    if (autoFocus && element !== null) {
      // Reading it renders what the focus goes to.
      void element.shadowRoot;
      element.focus();
    }
    // Only when the element is new, not when the prop changes.
  }, []);

  const hostProps = Object.fromEntries(Object.entries(props).flatMap(([name, value]) => hostPropOf(name, value)));

  // In capitals, like every attribute here; React makes a custom element's `true` an empty attribute.
  return autoFocus ? { ...hostProps, AUTOFOCUS: true } : hostProps;
}

function hostPropOf(name: string, value: unknown): [name: string, value: unknown][] {
  if (name === 'style' || /^on[A-Z]/.test(name)) {
    return [[name, value]];
  }

  const isHyphenated = /^(aria|data)-/.test(name);

  if (!isHyphenated && !attributeNames.has(name)) {
    return [];
  }

  // React makes a custom element's `true` an empty attribute, which `aria-*` does not know.
  const given = typeof value === 'boolean' && (isHyphenated || enumeratedNames.has(name)) ? String(value) : value;

  // In capitals, which HTML does not tell from small letters: a name the element has a property of (`title`) React would
  // set as that, and a prop that goes away would leave the text "undefined".
  return [[isHyphenated ? name : name === 'className' ? 'CLASS' : name.toUpperCase(), given]];
}
