export { appIdOf, basePathOf, openUrl };

/** The app a path belongs to, its first segment; `''`: the start page. */
const appIdOf = (path: string) => path.split('/')[1] ?? '';

const basePathOf = (appId: string) => `/${appId}`;

/**
 * Leads to a URL: of the shell without loading the page anew, told like the browser's own steps (`popstate`), so the
 * shell and the app that is shown follow both alike; of another site by the browser.
 */
function openUrl(href: string): void {
  const url = new URL(href, location.href);

  if (url.origin !== location.origin) {
    location.assign(url);
  } else if (url.href !== location.href) {
    history.pushState(null, '', url);
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
  }
}
