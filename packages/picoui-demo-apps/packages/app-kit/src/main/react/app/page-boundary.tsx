import type { ReactNode } from 'react';
import { Component } from 'react';

import { StatusView } from 'picoui/react';

export { PageBoundary };

type PageBoundaryProps = { path: string; children: ReactNode };

type PageBoundaryState = { failed: boolean; path: string };

/**
 * An error of a page shows in the page's place, so the frame and its navigation stay; another path tries again. React
 * reports the error itself. A class: React has no hook for it.
 */
class PageBoundary extends Component<PageBoundaryProps, PageBoundaryState> {
  override state: PageBoundaryState = { failed: false, path: this.props.path };

  static getDerivedStateFromError(): Partial<PageBoundaryState> {
    return { failed: true };
  }

  static getDerivedStateFromProps({ path }: PageBoundaryProps, state: PageBoundaryState): PageBoundaryState | null {
    return path === state.path ? null : { failed: false, path };
  }

  override render(): ReactNode {
    return this.state.failed ? <StatusView kind="error" /> : this.props.children;
  }
}
