import type { ReactElement } from 'react';
import { createElement, useEffect, useRef } from 'react';

import type { StatusViewElement, StatusViewKind, StatusViewLayout } from '../../../../main/index.js';
import '../../../../main/ui/status-view.js';

export type { StatusViewProps };
export { StatusView };

type StatusViewProps = {
  kind?: StatusViewKind;
  layout?: StatusViewLayout;
  heading?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

/**
 * The package's status view (`<ui-status-view>`, registered by its entry; the package has no React component of it):
 * why there is nothing (else) to show, inline in a page (`kind`: `empty`, `not-found`, …) or as a screen of its own.
 */
function StatusView({ kind, layout, heading, message, actionLabel, onAction }: StatusViewProps): ReactElement {
  const ref = useRef<StatusViewElement>(null);
  const action = useRef(onAction);

  action.current = onAction;

  useEffect(() => {
    const element = ref.current;
    const listener = () => action.current?.();

    element?.addEventListener('action', listener);

    return () => element?.removeEventListener('action', listener);
  }, []);

  return createElement('ui-status-view', { ref, kind, layout, heading, message, 'action-label': actionLabel });
}
