import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { LoginProvider } from '../index.js';
import { LoginElement } from '../index.js';
import type { LoginProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Login };

// None: one array, so an unchanged prop is no change.
const NO_PROVIDERS = constant<readonly LoginProvider[]>([]);

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    headline: '',
    subheadline: '',
    heading: '',
    submitLabel: '',
    submitting: false,
    error: '',
    providers: NO_PROVIDERS,
    signInWith: null,
  } as const satisfies Partial<Record<keyof LoginElement, unknown>>,
);

const tagOf = createRegistry('login', () => class extends LoginElement {});

/**
 * The React component of the login (`LoginElement`): the login screen around the app's form (the children), its
 * submit button and the providers' buttons. Its element class is registered on the first render on the client, under
 * a tag of its own (`internal-login-1`, …); on the server it renders only its children.
 */
function Login(props: LoginProps): ReactNode {
  const { logo, footer, hint, children } = props;

  const render = useUiElement<LoginElement>(tagOf, props, {
    properties: PROPERTY_DEFAULTS,
    server: children,
  });

  return render(
    logo === undefined ? null : createElement('span', { slot: 'logo', key: 'logo' }, logo),
    footer === undefined ? null : createElement('span', { slot: 'footer', key: 'footer' }, footer),
    hint === undefined ? null : createElement('span', { slot: 'hint', key: 'hint' }, hint),
    children,
  );
}
