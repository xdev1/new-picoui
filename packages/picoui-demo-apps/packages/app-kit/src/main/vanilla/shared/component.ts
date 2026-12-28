import { createRegistry, h } from 'picoui/internal';

import type { Watch } from '../../data/data-cache.js';
import type { AppKit, ViewComponent, ViewContent } from '../api/index.js';
import type { AppParts } from '../app/app-parts.js';
import { appAround } from '../app/app-parts.js';
import type { KitReader } from '../app/kit-reader.js';
import { createKitReader } from '../app/kit-reader.js';
import type { Shown } from './content.js';
import { createContentPlace } from './content.js';
import { tags } from './elements.js';
import { defineView } from './view.js';

export { componentView };

type Values = Readonly<Record<string, unknown>>;

type ComponentProps = {
  /** An `object` for the models; here it is a `ViewComponent`. */
  readonly component: object;
  readonly values: Values;
};

type ComponentFunction = (props: Values & { readonly kit: AppKit }) => ViewContent;

type ComponentClass = new() => HTMLElement;

const isClass = (component: ViewComponent): component is ComponentClass => component.prototype instanceof HTMLElement;

/**
 * A component of the app's: what its function gives, called again when something it read changed,
 * or its custom element with the values as its properties. An error of it shows in its place, so
 * what is around it stays.
 */
const componentView = defineView<ComponentProps>('component', (element) => {
  const place = createContentPlace(element);
  let current: ComponentProps | undefined;
  let app: Watch<AppParts> | undefined;
  let unfollow: (() => void) | undefined;
  let own: { readonly of: object; readonly element: HTMLElement; values: Values } | undefined;
  let isAsked = false;

  // All the changes of a moment are one call.
  const redraw = () => {
    if (!isAsked) {
      isAsked = true;

      queueMicrotask(() => {
        isAsked = false;

        if (app !== undefined) {
          draw();
        }
      });
    }
  };

  const reader: KitReader = createKitReader(() => app ?? appAround(element), redraw);

  const contentOf = ({ component, values }: ComponentProps): Shown => {
    if (!isClass(component as ViewComponent)) {
      own = undefined;

      return (component as ComponentFunction)({ ...values, kit: reader.kit });
    }

    if (own?.of !== component) {
      own = { of: component, element: elementOfClass(component as ComponentClass), values: {} };
    }

    for (const [key, value] of Object.entries(values)) {
      if (value !== own.values[key]) {
        Reflect.set(own.element, key, value);
      }
    }

    own.values = values;

    return own.element;
  };

  const draw = () => {
    if (current === undefined) {
      return;
    }

    let content: Shown;

    reader.begin();

    try {
      content = contentOf(current);
    } catch (error) {
      reportError(error);
      content = h(tags.statusView(), { kind: 'error' });
    }

    reader.end();
    place.show(content);
  };

  return {
    show: (props) => {
      current = props;

      if (app === undefined) {
        app = appAround(element);
        unfollow = app.subscribe(redraw);
      }

      draw();
    },
    end: () => {
      unfollow?.();
      app = undefined;
      reader.stop();
      place.end();
    },
  };
});

// A class the app registered is made as it is; any other is registered first, under an internal
// tag.
function elementOfClass(component: ComponentClass): HTMLElement {
  if (customElements.getName(component) === null) {
    createRegistry('app-kit-part', () => component)();
  }

  return new component();
}
