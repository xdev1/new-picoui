import type { RefObject } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';

import type { ListDetailElement } from 'picoui';

export { useStartSelection };

// Narrower than this (in its em, 16px), picoui's list with its detail shows one side at a time.
const TWO_SIDES_EM = 45;

/**
 * The chosen entry of a list with its detail: at the start the given one where both sides show,
 * else none, so a narrow window starts with the list. The ref is the `ListDetail`'s.
 */
function useStartSelection(
  id: string,
): [string, (id: string) => void, RefObject<ListDetailElement | null>] {
  const [selected, setSelected] = useState('');
  const ref = useRef<ListDetailElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;

    if (element === null) {
      return;
    }

    // Not measured at once: the element has a width only when the app frame around it has rendered.
    const resizes = new ResizeObserver(() => {
      const em = Number.parseFloat(getComputedStyle(element).fontSize);

      resizes.disconnect();

      if (element.clientWidth >= TWO_SIDES_EM * em) {
        setSelected(id);
      }
    });

    resizes.observe(element);

    return () => resizes.disconnect();
  }, []);

  return [selected, setSelected, ref];
}
