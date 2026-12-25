import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';

export { WatchedForm };

type WatchedFormProps = {
  /** Called once the fields have their start values, with what tells whether one differs from it now. */
  onReady: (hasChanges: () => boolean) => void;
  children?: ReactNode;
};

/** The fields of a form dialog, around them nothing to see. */
function WatchedForm({ onReady, children }: WatchedFormProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Only at the start: the start values are those of the first render.
  useEffect(() => {
    const form = ref.current?.closest('form');

    if (form) {
      const start = textOf(form);

      onReady(() => textOf(form) !== start);
    }
  }, []);

  return <div ref={ref}>{children}</div>;
}

const textOf = (form: HTMLFormElement) => JSON.stringify([...new FormData(form)]);
