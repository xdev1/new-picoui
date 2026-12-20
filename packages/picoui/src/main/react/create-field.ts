import type { ReactNode } from 'react';
import { useReducer } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import type { PropSyncOptions } from '../wrappers/prop-sync.js';
import { createPropSync } from '../wrappers/prop-sync.js';
import type { BindableProps } from './bind.js';
import { withBinding } from './bind.js';
import type { HostProps } from './host-props.js';
import { useUiElement } from './use-ui-element.js';

export { createField };

type FieldOptions<P> = PropSyncOptions & {
  // The property with the field's value, and its prop; `value` by default.
  valueProp?: 'value' | 'values' | 'checked';
  // The event that calls `onChange`.
  changeEvent: 'input' | 'change';
  // The props by the names of the element's properties, where React's differ; `name`: the field's, for an error.
  adapt?: (props: P, name: string) => P;
  // What it renders inside the element (its slots).
  children?: (props: P) => ReactNode;
};

/**
 * The React component of a field, with the adapter and the theme of the nearest `AppRoot`. Its props are those its
 * class declares (see `createPropSync`), with `bind`, `onChange` and `onBlur`. The class is registered on the first
 * render on the client, as a subclass under a tag of its own (`internal-<name>-1`, …); on the server it renders
 * nothing.
 */
function createField<E extends HTMLElement, P extends Pick<HostProps<E>, 'ref'> & BindableProps>(
  name: string,
  type: new() => E,
  { valueProp = 'value', changeEvent, adapt, children, defaults = {}, onlyGiven = [] }: FieldOptions<P>,
): (props: P) => ReactNode {
  const tagOf = createRegistry(name, () => class extends (type as CustomElementConstructor) {});
  const syncProps = createPropSync(type, { defaults, onlyGiven: [...onlyGiven, valueProp] });

  function Field(given: P): ReactNode {
    const props = withBinding(adapt?.(given, name) ?? given, valueProp);

    // Its own callbacks get the value, not React's event.
    const hostProps = { ...props, onChange: undefined, onBlur: undefined } as HostProps<E>;

    // A controlled field shows its prop, like React's `<input value>`: after a change by the user it renders again,
    // and the sync puts the prop's value back where the app did not take the user's (together with the app's own
    // render, where its `onChange` set a state).
    const [, renderAgain] = useReducer((count: number) => count + 1, 0);
    const controlled = Reflect.get(props, valueProp) !== undefined;

    const render = useUiElement<E>(tagOf, hostProps, {
      sync: (element) => syncProps(element, props),
      events: {
        [changeEvent]: (element) => {
          props.onChange?.(Reflect.get(element, valueProp) as never);

          if (controlled) {
            renderAgain();
          }
        },
        focusout: () => props.onBlur?.(),
      },
    });

    return render(children?.(props));
  }

  return Field;
}
