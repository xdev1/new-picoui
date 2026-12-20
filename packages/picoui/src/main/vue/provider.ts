import type { InjectionKey } from 'vue';
import { inject, onBeforeUnmount } from 'vue';

import type { ProviderHandle } from '../components/shared/ui-context.js';
import { assignProvider } from '../components/shared/ui-context.js';

export { providerKey, useProviderAssignment };

// The `AppRoot` around a component: its provider element. None of Vue's tree: the component's element asks the
// providers around it in the document.
const providerKey: InjectionKey<ProviderHandle> = Symbol('provider');

// For a component's element, given before it is in the page (again with each render: the same element is no
// change): it belongs to the `AppRoot` of Vue's tree, also where the document has it elsewhere (a `<Teleport>`).
// Called in a component's `setup`.
function useProviderAssignment(): (element: Element) => void {
  const handle = inject(providerKey, null);
  let assignedTo: Element | undefined;
  let end: (() => void) | undefined;

  onBeforeUnmount(() => end?.());

  return (element) => {
    if (handle !== null && element !== assignedTo) {
      end?.();
      assignedTo = element;
      end = assignProvider(element, handle);
    }
  };
}
