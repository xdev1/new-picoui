import type { AppHost } from 'app-api';
import { createContext, useContext, useEffect, useState } from 'react';

import { useDialogs } from 'picoui/react';

export type { PageChanges };
export { PageChangesContext, usePathname, useUnsavedChanges };

/** The frame's, for its pages. */
type PageChanges = {
  readonly host: AppHost;
  /** One per form with changes that are not saved. */
  readonly forms: Set<object>;
};

const PageChangesContext = createContext<PageChanges | null>(null);

/** Tells that the page has changes that are not saved: the user is asked before they leave it, or the app. */
function useUnsavedChanges(hasChanges: boolean): void {
  const changes = useContext(PageChangesContext);

  useEffect(() => {
    if (changes === null || !hasChanges) {
      return;
    }

    const { host, forms } = changes;
    const form = {};
    const endGuard = host.guardLeave(() => true);

    forms.add(form);

    return () => {
      forms.delete(form);
      endGuard();
    };
  }, [changes, hasChanges]);
}

/**
 * The path whose page is shown. It follows the URL, on a page with unsaved changes only once the user gave them up; when
 * they keep them, the URL goes back to the page's.
 */
function usePathname(forms: ReadonlySet<object>): string {
  const dialogs = useDialogs();
  const [pathname, setPathname] = useState(() => location.pathname);

  useEffect(() => {
    let shown = location.pathname;
    let entryKey = navigation.currentEntry?.key ?? '';
    let isAsking = false;
    const connection = new AbortController();

    const show = () => {
      shown = location.pathname;
      entryKey = navigation.currentEntry?.key ?? '';
      setPathname(shown);
    };

    const followUrl = async () => {
      if (isAsking) {
        return;
      }

      if (location.pathname === shown || forms.size === 0) {
        show();
        return;
      }

      isAsking = true;

      const answer = await dialogs.confirm({
        critical: true,
        title: 'Discard unsaved changes?',
        content: 'What you changed here is not saved yet.',
        buttons: { confirm: 'Discard', cancel: 'Keep editing' },
      });

      isAsking = false;

      // The app was left meanwhile: the URL is another one's.
      if (connection.signal.aborted) {
        return;
      }

      if (!answer.canceled) {
        show();
      } else if (navigation.currentEntry?.key !== entryKey) {
        navigation.traverseTo(entryKey).committed?.catch(show);
      }
    };

    show();
    window.addEventListener('popstate', () => void followUrl(), { signal: connection.signal });

    return () => connection.abort();
  }, [dialogs, forms]);

  return pathname;
}
