import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { FormActionsElement } from '../index.js';
import type { FormActionsProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { FormActions };

const tagOf = createRegistry('form-actions', () => class extends FormActionsElement {});

/**
 * The React component of the form actions (`FormActionsElement`): a form's buttons side by side, in a form layout with
 * the labels aside in the fields' column. Its element class is registered on the first render on the client, under a
 * tag of its own (`internal-form-actions-1`, …); on the server it renders only its children.
 */
function FormActions(props: FormActionsProps): ReactNode {
  const render = useUiElement<FormActionsElement>(tagOf, props, {
    // The server has no custom elements: the buttons without their row.
    server: props.children,
  });

  return render(props.children);
}
