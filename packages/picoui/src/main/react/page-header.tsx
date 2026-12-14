import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { PageHeaderElement } from '../index.js';
import type { PageHeaderProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { PageHeader };

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  { heading: '', subheading: '' } as const satisfies Partial<Record<keyof PageHeaderElement, unknown>>,
);

const tagOf = createRegistry('page-header', () => class extends PageHeaderElement {});

/**
 * The React component of the page header (`PageHeaderElement`): a page's title with its badges, its subtitle and
 * its actions. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-page-header-1`, …); on the server it renders nothing.
 */
function PageHeader(props: PageHeaderProps): ReactNode {
  const { badges, actions } = props;
  const render = useUiElement<PageHeaderElement>(tagOf, props, { properties: PROPERTY_DEFAULTS });

  return render(
    badges === undefined ? null : createElement('span', { slot: 'badges', key: 'badges' }, badges),
    actions === undefined ? null : createElement('span', { slot: 'actions', key: 'actions' }, actions),
  );
}
