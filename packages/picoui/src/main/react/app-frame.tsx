import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type {
  AppFrameLink,
  AppFrameModule,
  AppFrameNavigateDetail,
  AppFrameCrumb as ElementAppFrameCrumb,
} from '../index.js';
import { AppFrameElement } from '../index.js';
import type { AppFrameProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { useUiElement } from './use-ui-element.js';

export { AppFrame };

// None: one array each, so an unchanged prop is no change.
const NO_MODULES = constant<readonly AppFrameModule[]>([]);

const NO_LINKS = constant<readonly AppFrameLink[]>([]);

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    heading: '',
    active: '',
    homeHref: '/',
    hideBreadcrumb: false,
    modules: NO_MODULES,
    switcher: NO_LINKS,
    activeSwitcherItem: '',
    back: null,
    forward: null,
  } as const satisfies Partial<Record<keyof AppFrameElement, unknown>>,
);

const tagOf = createRegistry('app-frame', () => class extends AppFrameElement {});

const sameCrumbs = (a: readonly ElementAppFrameCrumb[], b: readonly ElementAppFrameCrumb[]) =>
  a.length === b.length && a.every((crumb, index) => crumb.label === b[index]!.label && crumb.href === b[index]!.href);

/**
 * The React component of the app frame (`AppFrameElement`): the app's header (its icon, title, modules, breadcrumb)
 * and its content, the children. With `onNavigate` the app's router navigates (the element's `navigate` is
 * canceled), with `onBack` and `onForward` it steps in its history. Its element class is registered on the first
 * render on the client, under a tag of its own (`internal-app-frame-1`, …); on the server it renders only its
 * children.
 */
function AppFrame(props: AppFrameProps): ReactNode {
  const { icon, end, crumbs = [], children, onNavigate, onBack, onForward, ...others } = props;

  const render = useUiElement<AppFrameElement>(tagOf, others, {
    properties: PROPERTY_DEFAULTS,
    // A crumb's text is the element's own; anything else React renders is in the crumb's slot (below).
    sync: (element) => {
      const next = crumbs.map(({ label, href }): ElementAppFrameCrumb => ({
        label: typeof label === 'string' || typeof label === 'number' ? String(label) : '',
        ...(href === undefined ? {} : { href }),
      }));

      if (!sameCrumbs(element.crumbs, next)) {
        element.crumbs = next;
      }
    },
    events: {
      navigate: (_element, event) => {
        if (onNavigate !== undefined) {
          event.preventDefault();
          onNavigate((event as CustomEvent<AppFrameNavigateDetail>).detail.href);
        }
      },
      back: (_element, event) => {
        if (onBack !== undefined) {
          event.preventDefault();
          onBack();
        }
      },
      forward: (_element, event) => {
        if (onForward !== undefined) {
          event.preventDefault();
          onForward();
        }
      },
    },
    // The server has no custom elements: the app's content without its frame.
    server: children,
  });

  return render(
    icon === undefined ? null : createElement('span', { slot: 'icon', key: 'icon' }, icon),
    rowSlot('end', end),
    ...crumbs.map(({ label }, index) =>
      typeof label === 'string' || typeof label === 'number'
        ? null
        : createElement('span', { slot: `crumb-${index}`, key: `crumb-${index}` }, label)
    ),
    children,
  );
}
