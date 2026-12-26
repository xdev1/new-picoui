import type { RefObject } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { ListDetailElement } from 'picoui';

export { useStartSelection };

// Narrower than this (in its em, 16px), picoui's list with its detail shows one side at a time.
const TWO_SIDES_EM = 45;

/**
 * The chosen entry of a list with its detail: at the start the given one (`undefined`: not known yet, its list is
 * still loaded) where both sides show, else none, so a narrow window starts with the list. The ref is the
 * `ListDetail`'s.
 */
function useStartSelection(
  id: string | undefined,
): [string, (id: string) => void, RefObject<ListDetailElement | null>] {
  const [selected, setSelected] = useState('');
  const [twoSides, setTwoSides] = useState(false);
  const started = useRef(false);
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
      setTwoSides(element.clientWidth >= TWO_SIDES_EM * em);
    });

    resizes.observe(element);

    return () => resizes.disconnect();
  }, []);

  useEffect(() => {
    if (twoSides && id !== undefined && !started.current) {
      started.current = true;
      setSelected(id);
    }
  }, [twoSides, id]);

  return [selected, setSelected, ref];
}
