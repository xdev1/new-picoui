import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { AvatarElement } from '../index.js';
import type { AvatarProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Avatar };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    name: '',
    src: '',
    size: 'medium',
    shape: 'circle',
  } as const satisfies Partial<Record<keyof AvatarElement, unknown>>,
);

const tagOf = createRegistry('avatar', () => class extends AvatarElement {});

/**
 * The React component of the avatar (`AvatarElement`): who or what something is about, as a small picture: a
 * photo, else an icon, else the name's initials. Its element class is registered on the first render on the
 * client, under a tag of its own (`internal-avatar-1`, …); on the server it renders nothing.
 */
function Avatar(props: AvatarProps): ReactNode {
  const render = useUiElement<AvatarElement>(tagOf, props, { properties: propertyDefaults });

  return render(props.children);
}
