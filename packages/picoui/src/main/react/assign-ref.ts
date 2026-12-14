import type { Ref } from 'react';

export { assignRef };

// Sets the app's ref to the element, and back to `null` when it goes away. A callback ref may return its own cleanup.
function assignRef<T>(ref: Ref<T> | undefined, element: T): (() => void) | undefined {
  if (typeof ref === 'function') {
    const cleanup = ref(element);

    return typeof cleanup === 'function' ? cleanup : () => ref(null);
  }

  if (ref !== undefined && ref !== null) {
    ref.current = element;

    return () => {
      ref.current = null;
    };
  }

  return undefined;
}
